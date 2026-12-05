import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageForm } from "@/components/admin/CmsForms";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { l3 } from "@/lib/admin/l3";
import { POLICY_SLUGS } from "@/lib/content";
import { db } from "@/lib/db";
import { findPlaceholders } from "@/lib/markdown";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Pages" };

const pathOf = (slug: string) => (POLICY_SLUGS.includes(slug) ? `/policies/${slug}` : `/${slug}`);

export default async function PagesAdmin({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireAdmin("content");
  const { edit } = await searchParams;
  const pages = await db.page.findMany({ orderBy: [{ kind: "asc" }, { slug: "asc" }] });
  const editing = pages.find((p) => p.id === edit) ?? pages[0];

  return (
    <>
      <PageTitle title="Pages" subtitle="Guides, your story and store policies. Drafts are never shown on the website." />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <nav className="grid content-start gap-1">
          {(["info", "policy"] as const).map((kind) => (
            <div key={kind} className="mb-3">
              <p className="mb-1 px-2 text-[11px] font-semibold tracking-wider text-ink-soft uppercase">{kind === "info" ? "Guides & story" : "Policies"}</p>
              {pages
                .filter((p) => p.kind === kind)
                .map((p) => {
                  const holes = findPlaceholders(JSON.stringify(p.body)).length;
                  return (
                    <Link key={p.id} href={`/admin/pages?edit=${p.id}`} className={cn("flex items-center justify-between gap-2 border px-3 py-2 text-sm transition", p.id === editing?.id ? "border-maroon bg-[#fffdf8] font-semibold text-maroon shadow-sm" : "border-transparent text-ink hover:border-gold/40 hover:bg-[#fffdf8]/70")}>
                      <span className="truncate">{l3(p.title).en}</span>
                      <Badge tone={p.isPublished ? "green" : holes ? "gold" : "neutral"}>{p.isPublished ? "live" : holes ? `${holes} to fill` : "draft"}</Badge>
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>
        {editing && (
          <Card
            title={l3(editing.title).en}
            actions={
              editing.isPublished && (
                <a href={pathOf(editing.slug)} target="_blank" className="inline-flex items-center gap-1 text-sm text-maroon hover:underline">
                  View <ExternalLink className="size-3.5" />
                </a>
              )
            }
          >
            <PageForm key={editing.id} id={editing.id} title={l3(editing.title)} body={l3(editing.body)} seoDesc={l3(editing.seoDesc)} isPublished={editing.isPublished} path={pathOf(editing.slug)} />
          </Card>
        )}
      </div>
    </>
  );
}
