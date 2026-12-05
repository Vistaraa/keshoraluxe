import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { Badge, Card, PageTitle, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { deleteReview, setReviewApproval } from "./actions";

export const metadata: Metadata = { title: "Reviews" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  await requireAdmin("content");
  const sp = await searchParams;
  const filter = sp.filter === "approved" || sp.filter === "all" ? sp.filter : "pending";
  const where = filter === "pending" ? { isApproved: false } : filter === "approved" ? { isApproved: true } : {};

  const rows = await db.review.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { product: { select: { sku: true, slug: true } } },
  });

  return (
    <>
      <PageTitle title="Patron Reviews" subtitle="Approve or remove customer reviews submitted on product pages." />
      <div className="mb-5 flex flex-wrap gap-2 text-sm">
        {(
          [
            ["pending", "Pending moderation"],
            ["approved", "Approved"],
            ["all", "All"],
          ] as const
        ).map(([key, label]) => (
          <Link
            key={key}
            href={`/admin/reviews?filter=${key}`}
            className={cn(
              "inline-flex min-h-9 items-center border px-3.5 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition",
              filter === key ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
              FOCUS_RING,
            )}
          >
            {label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <Card>
          <p className="py-8 text-center text-sm text-ink-soft">No reviews matching this filter.</p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {rows.map((r) => (
            <Card key={r.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex gap-0.5 text-gold-600" role="img" aria-label={`${r.rating} / 5`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={cn("size-4", i < r.rating ? "fill-current" : "text-line")} aria-hidden />
                      ))}
                    </div>
                    <span className="font-semibold text-maroon">{r.name}</span>
                    <Badge tone={r.isApproved ? "green" : "gold"}>{r.isApproved ? "Approved" : "Pending"}</Badge>
                    <span className="text-xs text-ink-soft">· {r.product.sku} · {dt.format(r.createdAt)}</span>
                  </div>
                  {r.title && <p className="font-semibold text-ink">{r.title}</p>}
                  {r.body && <p className="text-sm leading-relaxed text-ink-soft">{r.body}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <form action={setReviewApproval.bind(null, r.id, !r.isApproved)}>
                    <button type="submit" className={btnCls(r.isApproved ? "outline" : "primary")}>
                      {r.isApproved ? "Hide" : "Approve"}
                    </button>
                  </form>
                  <form action={deleteReview.bind(null, r.id)}>
                    <button type="submit" className={btnCls("danger")}>
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
