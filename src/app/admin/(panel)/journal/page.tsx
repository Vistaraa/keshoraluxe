import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PostForm } from "@/components/admin/CmsForms";
import { Badge, BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { l3 } from "@/lib/admin/l3";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Journal" };

const ymd = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d) : "");

export default async function JournalAdmin({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const posts = await db.blogPost.findMany({ orderBy: [{ publishedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }] });
  const editing = posts.find((p) => p.id === sp.edit);
  const empty = { en: "", gu: "", hi: "" };
  return (
    <>
      <PageTitle
        title="Journal"
        subtitle="Stories about craft, care and heritage — good for customers and for Google."
        actions={editing && <BtnLink href="/admin/journal" variant="outline"><Plus className="size-4" /> New story</BtnLink>}
      />
      {(sp.saved || sp.deleted) && <div className="mb-4"><Notice>{sp.deleted ? "Story deleted." : "Saved."}</Notice></div>}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="grid content-start gap-2">
          {posts.map((p) => (
            <Link key={p.id} href={`/admin/journal?edit=${p.id}`} className={cn("border bg-[#fffdf8] p-3 text-sm transition hover:border-maroon", p.id === editing?.id ? "border-maroon ring-2 ring-gold/40" : "border-gold/45")}>
              <span className="block font-semibold text-maroon">{l3(p.title).en}</span>
              <span className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
                <Badge tone={p.publishedAt ? "green" : "neutral"}>{p.publishedAt ? "live" : "draft"}</Badge> {ymd(p.publishedAt)}
              </span>
            </Link>
          ))}
        </div>
        <Card title={editing ? "Edit story" : "New story"}>
          <PostForm
            key={editing?.id ?? "new"}
            initial={
              editing
                ? { id: editing.id, slug: editing.slug, title: l3(editing.title), excerpt: l3(editing.excerpt), body: l3(editing.body), cover: editing.cover ?? "", publish: !!editing.publishedAt, publishedOn: ymd(editing.publishedAt) }
                : { slug: "", title: empty, excerpt: empty, body: empty, cover: "", publish: false, publishedOn: "" }
            }
          />
        </Card>
      </div>
    </>
  );
}
