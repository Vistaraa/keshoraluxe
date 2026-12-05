import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { BannerForm } from "@/components/admin/ContentForms";
import { Badge, BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { l3 } from "@/lib/admin/l3";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Hero banners" };

export default async function BannersPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const banners = await db.banner.findMany({ where: { placement: "HOME_HERO" }, orderBy: { sortOrder: "asc" } });
  const editing = banners.find((b) => b.id === sp.edit);
  const empty = { en: "", gu: "", hi: "" };

  return (
    <>
      <PageTitle
        title="Hero banners"
        subtitle="The large rotating slides at the top of the home page. Wide photos work best (at least 1600 px across); add a phone photo for portrait screens, or a background video."
        actions={
          editing && (
            <BtnLink href="/admin/banners" variant="outline">
              <Plus className="size-4" /> New banner
            </BtnLink>
          )
        }
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-4">
          <Notice>{sp.deleted ? "Banner deleted." : "Saved."}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_460px]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          {banners.length === 0 && <p className="text-sm text-ink-soft">No banners yet.</p>}
          {banners.map((b) => (
            <Link
              key={b.id}
              href={`/admin/banners?edit=${b.id}`}
              className={cn("flex gap-3 border bg-[#fffdf8] p-3 transition hover:border-maroon", b.id === sp.edit ? "border-maroon ring-2 ring-gold/40" : "border-gold/45")}
            >
              <span className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden border border-gold/30 bg-ivory">
                <Image src={b.image} alt="" fill sizes="80px" unoptimized={b.image.endsWith(".svg")} className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-maroon">{l3(b.title).en}</span>
                <span className="mt-1 line-clamp-2 block text-xs text-ink-soft">{l3(b.subtitle).en}</span>
                <span className="mt-2 flex gap-1">
                  <Badge tone={b.isActive ? "green" : "neutral"}>{b.isActive ? "showing" : "hidden"}</Badge>
                  <Badge>#{b.sortOrder}</Badge>
                </span>
              </span>
            </Link>
          ))}
        </div>
        <Card title={editing ? "Edit banner" : "New banner"} className="lg:sticky lg:top-16 lg:self-start">
          <BannerForm
            key={editing?.id ?? "new"}
            initial={
              editing
                ? {
                    id: editing.id,
                    eyebrow: l3(editing.eyebrow),
                    title: l3(editing.title),
                    subtitle: l3(editing.subtitle),
                    ctaLabel: l3(editing.ctaLabel),
                    ctaHref: editing.ctaHref ?? "",
                    image: editing.image,
                    imageMob: editing.imageMob ?? "",
                    video: editing.video ?? "",
                    sortOrder: editing.sortOrder,
                    isActive: editing.isActive,
                  }
                : { eyebrow: empty, title: empty, subtitle: empty, ctaLabel: empty, ctaHref: "", image: "", imageMob: "", video: "", sortOrder: banners.length, isActive: true }
            }
          />
        </Card>
      </div>
    </>
  );
}
