import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, FileSpreadsheet, FileText, Inbox, Gem, ImageOff, IndianRupee, Languages, Package, PackageX, Plus, ShieldAlert, ShoppingCart, Star } from "lucide-react";
import { CornerFlourish } from "@/components/royal";
import { BtnLink, Card, Notice, PageTitle } from "@/components/admin/ui";
import { requireAdmin, can } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/settings";
import { formatINR, PURITY_LABEL } from "@/lib/pricing";

export const metadata: Metadata = { title: "Dashboard" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdmin();
  const { denied } = await searchParams;

  const todayStart = new Date(`${day.format(new Date())}T00:00:00+05:30`);
  const [newEnquiries, upcomingAppts, pendingReviews, returns, toPack, ordersToday, revenueToday, rates, statusCounts, outOfStock, noImages, noGu, noHi, goldNoHuid, logs] = await Promise.all([
    db.enquiry.count({ where: { status: "NEW" } }),
    db.appointment.count({ where: { status: { in: ["NEW", "CONTACTED"] }, date: { gte: todayStart } } }),
    db.review.count({ where: { isApproved: false } }),
    db.order.count({ where: { status: "RETURN_REQUESTED" } }),
    db.order.count({ where: { status: { in: ["PAID", "CONFIRMED"] } } }),
    db.order.count({ where: { createdAt: { gte: todayStart }, status: { notIn: ["PENDING", "CANCELLED"] } } }),
    db.order.aggregate({ where: { createdAt: { gte: todayStart }, status: { notIn: ["PENDING", "CANCELLED"] } }, _sum: { total: true } }),
    db.metalRate.findMany({ orderBy: { ratePerGram: "desc" } }),
    db.product.groupBy({ by: ["status"], _count: true }),
    db.product.count({ where: { status: "LIVE", stock: 0, pricingMode: { not: "ON_REQUEST" } } }),
    db.product.count({ where: { images: { none: {} } } }),
    db.product.count({ where: { translations: { none: { locale: "gu" } } } }),
    db.product.count({ where: { translations: { none: { locale: "hi" } } } }),
    db.product.count({ where: { status: "LIVE", metal: "GOLD", huid: null } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { admin: { select: { name: true } } } }),
  ]);
  const [store, draftPolicies] = await Promise.all([getStoreSettings(), db.page.count({ where: { kind: "policy", isPublished: false } })]);
  const count = (s: string) => statusCounts.find((c) => c.status === s)?._count ?? 0;
  const lastRate = rates.reduce<Date | null>((d, r) => (!d || r.updatedAt > d ? r.updatedAt : d), null);
  const ratesStale = !lastRate || day.format(lastRate) !== day.format(new Date());

  const todos = [
    { n: newEnquiries, icon: Inbox, text: "new enquiries to answer", href: "/admin/enquiries?status=NEW" },
    { n: upcomingAppts, icon: CalendarClock, text: "upcoming appointments", href: "/admin/appointments" },
    { n: pendingReviews, icon: Star, text: "customer reviews awaiting approval", href: "/admin/reviews?filter=pending" },
    { n: returns, icon: PackageX, text: "return requests to review", href: "/admin/orders?status=RETURN_REQUESTED" },
    ...(!store.gstin || !store.state || !store.legalName
      ? [{ n: -1, icon: ShieldAlert, text: "Add your legal name, GSTIN and state in Store settings — needed on GST invoices", href: "/admin/settings" }]
      : []),
    { n: draftPolicies, icon: FileText, text: "store policies are still drafts — fill in and publish", href: "/admin/pages" },
    ...(!store.whatsapp ? [{ n: -1, icon: ShieldAlert, text: "Add your WhatsApp number in Store settings", href: "/admin/settings" }] : []),
    { n: noImages, icon: ImageOff, text: "products have no images", href: "/admin/products?issue=no-images" },
    { n: noGu, icon: Languages, text: "products have no Gujarati name", href: "/admin/products?issue=no-gu" },
    { n: noHi, icon: Languages, text: "products have no Hindi name", href: "/admin/products?issue=no-hi" },
    { n: goldNoHuid, icon: ShieldAlert, text: "live gold products have no HUID", href: "/admin/products?issue=gold-no-huid" },
    { n: outOfStock, icon: PackageX, text: "live products are out of stock", href: "/admin/products?issue=out-of-stock" },
  ].filter((t) => t.n !== 0);

  return (
    <>
      <PageTitle
        title={`Namaste, ${admin.name.split(" ")[0]}`}
        subtitle="Royal command centre for orders, treasury inventory, live bullion rates, and storefront curation."
        actions={
          <>
            {can(admin.role, "products") && (
              <BtnLink href="/admin/products/import" variant="outline">
                <FileSpreadsheet className="size-4" /> Bulk Excel Listing
              </BtnLink>
            )}
            <BtnLink href="/admin/products/new">
              <Plus className="size-4" /> Add product
            </BtnLink>
          </>
        }
      />
      {denied && (
        <div className="mb-6">
          <Notice kind="error">Your role doesn&apos;t have access to that page.</Notice>
        </div>
      )}

      {can(admin.role, "rates") && ratesStale && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-gold bg-gold-50 px-5 py-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-gold-800">
            <AlertTriangle className="size-5" />
            Today&apos;s gold rate hasn&apos;t been updated yet{lastRate ? ` (last: ${dt.format(lastRate)})` : ""}.
          </p>
          <BtnLink href="/admin/rates" variant="gold" className="h-9">
            Update rates
          </BtnLink>
        </div>
      )}

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Stat label="Orders to pack" value={toPack} href="/admin/orders?status=PAID" icon={ShoppingCart} />
        <Stat label="Orders today" value={ordersToday} href="/admin/orders" icon={ShoppingCart} />
        <Stat label="Sales today" value={formatINR(Number(revenueToday._sum.total ?? 0))} href="/admin/orders" icon={IndianRupee} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Live products" value={count("LIVE")} href="/admin/products?status=LIVE" icon={Package} />
        <Stat label="Drafts" value={count("DRAFT")} href="/admin/products?status=DRAFT" icon={Package} />
        <Stat label="Out of stock" value={outOfStock} href="/admin/products?status=LIVE" icon={PackageX} />
        <Stat label="Archived" value={count("ARCHIVED")} href="/admin/products?status=ARCHIVED" icon={Package} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card
          title="Today's rates"
          actions={
            can(admin.role, "rates") && (
              <Link href="/admin/rates" className="text-sm font-semibold text-maroon hover:underline">
                Edit
              </Link>
            )
          }
        >
          {rates.length === 0 ? (
            <p className="text-sm text-ink-soft">No rates set yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {rates.map((r) => (
                <li key={r.purity} className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-sm text-ink">
                    <Gem className="size-4 text-gold" /> {PURITY_LABEL[r.purity]}
                  </span>
                  <span className="font-semibold text-kumkum tabular-nums">{formatINR(Number(r.ratePerGram))}/g</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="To do">
          {todos.length === 0 ? (
            <p className="flex items-center gap-2 text-sm font-medium text-emerald">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden /> Everything looks complete.
            </p>
          ) : (
            <ul className="space-y-1">
              {todos.map((t) => (
                <li key={t.text}>
                  <Link href={t.href} className="flex min-h-10 items-center gap-3 rounded-md px-2 py-2 text-sm transition hover:bg-sandal/40">
                    <t.icon className="size-4 shrink-0 text-gold-text" aria-hidden />
                    <span>
                      {t.n > 0 && <strong className="text-maroon">{t.n}</strong>} {t.text}
                    </span>
                    <ArrowRight className="ml-auto size-4 text-ink-soft" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="Recent activity"
        className="mt-6"
        actions={
          can(admin.role, "settings") && (
            <Link href="/admin/audit" className="text-sm font-semibold text-maroon hover:underline">
              View all audit logs →
            </Link>
          )
        }
      >
        {logs.length === 0 ? (
          <p className="text-sm text-ink-soft">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>
                  <strong className="text-maroon">{l.admin.name}</strong> <span className="text-ink-soft">{describe(l.action)}</span>
                </span>
                <span className="text-xs text-ink-soft">{dt.format(l.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function describe(action: string) {
  const [entity, verb] = action.split(".");
  const verbs: Record<string, string> = { create: "created a", update: "updated a", delete: "deleted a", archive: "archived a", duplicate: "duplicated a" };
  if (entity === "rates") return "updated the metal rates";
  if (entity === "settings") return "updated store settings";
  if (entity === "product" && verb === "import") return "imported bulk catalogue via Excel / CSV";
  if (entity === "order") return verb === "status" ? "changed an order status" : "added an order note";
  return `${verbs[verb] ?? verb} ${entity}`;
}

function Stat({ label, value, href, icon: Icon }: { label: string; value: number | string; href: string; icon: typeof Package }) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden border border-gold/55 bg-[#fffdf8] p-5 shadow-[var(--shadow-card)] transition duration-200 hover:-translate-y-0.5 hover:border-maroon"
    >
      <div aria-hidden className="pointer-events-none absolute inset-[4px] border border-gold/20" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-5 text-gold/70" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-5 rotate-90 text-gold/70" />
      <div className="relative flex items-center justify-between gap-2">
        <span className="grid size-9 place-items-center border border-gold/45 bg-ivory-dark text-gold-text">
          <Icon className="size-4.5" aria-hidden />
        </span>
        <ArrowRight className="size-4 text-gold-text opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
      </div>
      <p className="relative mt-3 font-heading text-3xl font-semibold text-maroon tabular-nums">{value}</p>
      <p className="relative mt-0.5 font-heading text-[11px] tracking-[0.14em] text-ink-soft uppercase">{label}</p>
    </Link>
  );
}
