import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { TestimonialForm } from "@/components/admin/ContentForms";
import { Badge, BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { l3 } from "@/lib/admin/l3";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const rows = await db.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  const editing = rows.find((r) => r.id === sp.edit);

  return (
    <>
      <PageTitle
        title="Testimonials"
        subtitle="Customer words shown on the home page. Only add real reviews, with the customer's permission."
        actions={
          editing && (
            <BtnLink href="/admin/testimonials" variant="outline">
              <Plus className="size-4" /> New testimonial
            </BtnLink>
          )
        }
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-4">
          <Notice>{sp.deleted ? "Testimonial deleted." : "Saved."}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <div className="grid content-start gap-3">
          {rows.length === 0 && <p className="text-sm text-ink-soft">No testimonials yet.</p>}
          {rows.map((r) => (
            <Link
              key={r.id}
              href={`/admin/testimonials?edit=${r.id}`}
              className={cn("block border bg-[#fffdf8] p-4 transition hover:border-maroon", r.id === sp.edit ? "border-maroon ring-2 ring-gold/40" : "border-gold/45")}
            >
              <p className="font-display text-lg text-ink italic">“{l3(r.quote).en}”</p>
              <p className="mt-2 flex items-center gap-2 text-sm">
                <span className="font-semibold text-maroon">{r.name}</span>
                {r.city && <span className="text-ink-soft">· {r.city}</span>}
                <span className="text-gold">{"★".repeat(r.rating)}</span>
                <Badge tone={r.isActive ? "green" : "neutral"}>{r.isActive ? "visible" : "hidden"}</Badge>
              </p>
            </Link>
          ))}
        </div>
        <Card title={editing ? "Edit testimonial" : "New testimonial"} className="lg:sticky lg:top-16 lg:self-start">
          <TestimonialForm
            key={editing?.id ?? "new"}
            initial={
              editing
                ? { id: editing.id, name: editing.name, city: editing.city ?? "", quote: l3(editing.quote), rating: editing.rating, sortOrder: editing.sortOrder, isActive: editing.isActive }
                : { name: "", city: "", quote: { en: "", gu: "", hi: "" }, rating: 5, sortOrder: rows.length, isActive: true }
            }
          />
        </Card>
      </div>
    </>
  );
}
