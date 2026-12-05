import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { FaqForm } from "@/components/admin/CmsForms";
import { Badge, BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { l3 } from "@/lib/admin/l3";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "FAQ" };

const CAT: Record<string, string> = { pricing: "Pricing", quality: "Hallmark & quality", orders: "Orders & delivery", general: "General" };

export default async function FaqAdmin({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const rows = await db.faqItem.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] });
  const editing = rows.find((r) => r.id === sp.edit);
  const empty = { en: "", gu: "", hi: "" };
  return (
    <>
      <PageTitle
        title="FAQ"
        subtitle="Questions shown on the FAQ page (and up to five on the home page)."
        actions={editing && <BtnLink href="/admin/faq" variant="outline"><Plus className="size-4" /> New question</BtnLink>}
      />
      {(sp.saved || sp.deleted) && <div className="mb-4"><Notice>{sp.deleted ? "Question deleted." : "Saved."}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[1fr_460px]">
        <div className="grid content-start gap-2">
          {rows.map((r) => (
            <Link key={r.id} href={`/admin/faq?edit=${r.id}`} className={cn("border bg-[#fffdf8] p-3 text-sm transition hover:border-maroon", r.id === editing?.id ? "border-maroon ring-2 ring-gold/40" : "border-gold/45", !r.isActive && "opacity-50")}>
              <span className="block font-semibold text-maroon">{l3(r.question).en}</span>
              <span className="mt-1 flex gap-1.5">
                <Badge>{CAT[r.category] ?? r.category}</Badge>
                {r.showOnHome && <Badge tone="gold">home</Badge>}
                {(!l3(r.question).gu || !l3(r.question).hi) && <Badge tone="red">translation missing</Badge>}
              </span>
            </Link>
          ))}
        </div>
        <Card title={editing ? "Edit question" : "New question"} className="lg:sticky lg:top-16 lg:self-start">
          <FaqForm
            key={editing?.id ?? "new"}
            initial={
              editing
                ? { id: editing.id, category: editing.category, question: l3(editing.question), answer: l3(editing.answer), sortOrder: editing.sortOrder, isActive: editing.isActive, showOnHome: editing.showOnHome }
                : { category: "general", question: empty, answer: empty, sortOrder: rows.length, isActive: true, showOnHome: false }
            }
          />
        </Card>
      </div>
    </>
  );
}
