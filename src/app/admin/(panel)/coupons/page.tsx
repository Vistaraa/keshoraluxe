import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { CouponForm } from "./CouponForm";

export const metadata: Metadata = { title: "Coupons" };

const ymd = (d: Date | null) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d) : "");

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ edit?: string; saved?: string; deleted?: string }> }) {
  await requireAdmin("coupons");
  const sp = await searchParams;
  const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  const editing = coupons.find((c) => c.id === sp.edit);
  const now = new Date();

  return (
    <>
      <PageTitle
        title="Coupons"
        subtitle="Discount codes customers can enter in the cart."
        actions={
          editing && (
            <BtnLink href="/admin/coupons" variant="outline">
              <Plus className="size-4" /> New coupon
            </BtnLink>
          )
        }
      />
      {(sp.saved || sp.deleted) && (
        <div className="mb-4">
          <Notice>{sp.deleted ? "Coupon removed." : "Saved."}</Notice>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <div className="grid content-start gap-3">
          {coupons.length === 0 && <p className="text-sm text-ink-soft">No coupons yet.</p>}
          {coupons.map((c) => {
            const expired = c.expiresAt && c.expiresAt < now;
            const desc =
              c.type === "FLAT" ? `${formatINR(Number(c.value))} off` : c.type === "PERCENT" ? `${Number(c.value)}% off` : `${Number(c.value)}% off making`;
            return (
              <Link
                key={c.id}
                href={`/admin/coupons?edit=${c.id}`}
                className={cn("flex flex-wrap items-center justify-between gap-3 border bg-[#fffdf8] p-4 transition hover:border-maroon", c.id === sp.edit ? "border-maroon ring-2 ring-gold/40" : "border-gold/45")}
              >
                <span>
                  <span className="font-heading text-lg font-semibold tracking-wider text-maroon">{c.code}</span>
                  <span className="block text-sm text-ink-soft">
                    {desc}
                    {c.minOrder && ` · min ${formatINR(Number(c.minOrder))}`}
                    {c.maxDiscount && ` · max ${formatINR(Number(c.maxDiscount))}`}
                  </span>
                </span>
                <span className="flex items-center gap-2 text-xs text-ink-soft">
                  used {c.usedCount}
                  {c.usageLimit ? `/${c.usageLimit}` : ""}
                  <Badge tone={!c.isActive || expired ? "neutral" : "green"}>{!c.isActive ? "off" : expired ? "expired" : "active"}</Badge>
                </span>
              </Link>
            );
          })}
        </div>
        <Card title={editing ? `Edit ${editing.code}` : "New coupon"} className="lg:sticky lg:top-16 lg:self-start">
          <CouponForm
            key={editing?.id ?? "new"}
            initial={
              editing
                ? {
                    id: editing.id,
                    code: editing.code,
                    type: editing.type,
                    value: String(editing.value),
                    minOrder: editing.minOrder ? String(editing.minOrder) : "",
                    maxDiscount: editing.maxDiscount ? String(editing.maxDiscount) : "",
                    startsAt: ymd(editing.startsAt),
                    expiresAt: ymd(editing.expiresAt),
                    usageLimit: editing.usageLimit ? String(editing.usageLimit) : "",
                    isActive: editing.isActive,
                  }
                : { code: "", type: "PERCENT", value: "", minOrder: "", maxDiscount: "", startsAt: "", expiresAt: "", usageLimit: "", isActive: true }
            }
          />
        </Card>
      </div>
    </>
  );
}
