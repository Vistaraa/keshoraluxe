import type { Metadata } from "next";
import Link from "next/link";
import type { LeadStatus } from "@prisma/client";
import { MessageCircle, Phone } from "lucide-react";
import { LeadEditor } from "@/components/admin/LeadEditor";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/shop/phone";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Enquiries" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const TYPE: Record<string, string> = { CONTACT: "General", BRIDAL: "Bridal", CUSTOM_DESIGN: "Custom design", PRODUCT: "Product" };
const tone = (s: LeadStatus) => (s === "NEW" ? "gold" : s === "CONVERTED" ? "green" : "neutral") as "gold" | "green" | "neutral";

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ edit?: string; status?: string }> }) {
  await requireAdmin("leads");
  const sp = await searchParams;
  const status = ["NEW", "CONTACTED", "CONVERTED", "CLOSED"].includes(sp.status ?? "") ? (sp.status as LeadStatus) : undefined;
  const rows = await db.enquiry.findMany({
    where: {
      NOT: { name: "Newsletter Subscriber" },
      ...(status ? { status } : {}),
    },
    include: { product: { select: { sku: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const editing = rows.find((r) => r.id === sp.edit) ?? (sp.edit ? await db.enquiry.findUnique({ where: { id: sp.edit }, include: { product: { select: { sku: true } } } }) : null);

  return (
    <>
      <PageTitle title="Enquiries" subtitle="Messages from the contact form, bridal and custom-design requests." />
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        {["", "NEW", "CONTACTED", "CONVERTED", "CLOSED"].map((s) => (
          <Link
            key={s}
            href={`/admin/enquiries${s ? `?status=${s}` : ""}`}
            className={cn(
              "inline-flex min-h-9 items-center border px-3 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2",
              (sp.status ?? "") === s ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
            )}
          >
            {s ? s.toLowerCase() : "all"}
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="grid content-start gap-3">
          {rows.length === 0 && <p className="text-sm text-ink-soft">No enquiries.</p>}
          {rows.map((r) => (
            <Link
              key={r.id}
              href={`/admin/enquiries?edit=${r.id}${sp.status ? `&status=${sp.status}` : ""}`}
              className={cn(
                "block border bg-[#fffdf8] p-4 transition hover:border-maroon focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2",
                r.id === editing?.id ? "border-maroon ring-2 ring-gold/40" : "border-gold/45",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-maroon">
                  {r.name} <span className="font-normal text-ink-soft">· {TYPE[r.type]}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-ink-soft">
                  {dt.format(r.createdAt)} <Badge tone={tone(r.status)}>{r.status.toLowerCase()}</Badge>
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{r.message}</p>
            </Link>
          ))}
        </div>
        {editing && (
          <Card
            title={editing.name}
            className="order-first lg:order-last lg:sticky lg:top-16 lg:self-start"
            actions={
              <Link href={`/admin/enquiries${sp.status ? `?status=${sp.status}` : ""}`} className="text-xs font-semibold text-ink-soft hover:text-maroon lg:hidden">
                Close
              </Link>
            }
          >
            <div className="mb-4 space-y-2 text-sm">
              <p className="flex flex-wrap gap-4">
                <a href={`tel:${editing.phone}`} className="inline-flex items-center gap-1 text-maroon hover:underline">
                  <Phone className="size-4" /> {formatPhone(editing.phone)}
                </a>
                <a href={`https://wa.me/${editing.phone.replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#188647] hover:underline">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </p>
              {editing.email && <p>{editing.email}</p>}
              <p className="text-ink-soft">
                {TYPE[editing.type]} · {editing.locale.toUpperCase()} · {dt.format(editing.createdAt)}
                {editing.product && ` · ${editing.product.sku}`}
              </p>
              <p className="rounded-md bg-ivory p-3 whitespace-pre-line">{editing.message}</p>
              {editing.meta && typeof editing.meta === "object" && !Array.isArray(editing.meta) && (
                <dl className="grid grid-cols-2 gap-2 border border-gold/35 bg-ivory-dark/70 p-3 text-xs">
                  {Object.entries(editing.meta as Record<string, unknown>)
                    .filter(([, v]) => v !== null && v !== "")
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt className="font-heading text-[10px] tracking-wider text-gold-text uppercase">{k}</dt>
                        <dd className="mt-0.5 truncate font-medium text-maroon">{String(v)}</dd>
                      </div>
                    ))}
                </dl>
              )}
              {editing.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {editing.attachments.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="block border border-gold/45 p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="Reference" className="size-16 object-cover" />
                    </a>
                  ))}
                </div>
              )}
            </div>
            <LeadEditor key={editing.id} kind="enquiry" id={editing.id} status={editing.status} note={editing.adminNote ?? ""} />
          </Card>
        )}
      </div>
    </>
  );
}
