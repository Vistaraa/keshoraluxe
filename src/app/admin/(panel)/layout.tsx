import { Sidebar, type SideNavItem } from "@/components/admin/Sidebar";
import Link from "next/link";
import { ExternalLink, FileSpreadsheet, Gem, Plus, TriangleAlert } from "lucide-react";
import { btnCls } from "@/components/admin/ui";
import { Lotus } from "@/components/royal";
import { can, requireAdmin, type Permission } from "@/lib/admin/auth";
import { testModeEnabled } from "@/lib/env";

const NAV: (SideNavItem & { permission: Permission })[] = [
  { key: "dashboard", label: "Dashboard", href: "/admin", permission: "dashboard", group: "Operations" },
  { key: "orders", label: "Orders", href: "/admin/orders", permission: "orders", group: "Operations" },
  { key: "customers", label: "Patrons & Customers", href: "/admin/customers", permission: "orders", group: "Operations" },
  { key: "enquiries", label: "Enquiries", href: "/admin/enquiries", permission: "leads", group: "Operations" },
  { key: "appointments", label: "Appointments", href: "/admin/appointments", permission: "leads", group: "Operations" },
  { key: "newsletter", label: "Newsletter", href: "/admin/newsletter", permission: "leads", group: "Operations" },
  { key: "messages", label: "Messages", href: "/admin/messages", permission: "orders", group: "Operations" },
  { key: "products", label: "Products", href: "/admin/products", permission: "products", group: "Catalogue & Pricing" },
  { key: "fileSpreadsheet", label: "Bulk Excel Import", href: "/admin/products/import", permission: "products", group: "Catalogue & Pricing" },
  { key: "categories", label: "Categories", href: "/admin/categories", permission: "catalog", group: "Catalogue & Pricing" },
  { key: "collections", label: "Collections", href: "/admin/collections", permission: "catalog", group: "Catalogue & Pricing" },
  { key: "rates", label: "Gold & metal rates", href: "/admin/rates", permission: "rates", group: "Catalogue & Pricing" },
  { key: "coupons", label: "Coupons", href: "/admin/coupons", permission: "coupons", group: "Catalogue & Pricing" },
  { key: "banners", label: "Hero banners", href: "/admin/banners", permission: "content", group: "Storefront CMS" },
  { key: "media", label: "Site photos & video", href: "/admin/media", permission: "content", group: "Storefront CMS" },
  { key: "pages", label: "Pages & policies", href: "/admin/pages", permission: "content", group: "Storefront CMS" },
  { key: "journal", label: "Journal", href: "/admin/journal", permission: "content", group: "Storefront CMS" },
  { key: "faq", label: "FAQ", href: "/admin/faq", permission: "content", group: "Storefront CMS" },
  { key: "testimonials", label: "Testimonials", href: "/admin/testimonials", permission: "content", group: "Storefront CMS" },
  { key: "reviews", label: "Reviews", href: "/admin/reviews", permission: "content", group: "Storefront CMS" },
  { key: "settings", label: "Store settings", href: "/admin/settings", permission: "settings", group: "System" },
  { key: "staff", label: "Staff & roles", href: "/admin/staff", permission: "staff", group: "System" },
  { key: "audit", label: "Audit Trail", href: "/admin/audit", permission: "settings", group: "System" },
  { key: "launch", label: "Launch checklist", href: "/admin/launch", permission: "settings", group: "System" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const items = NAV.filter((n) => can(admin.role, n.permission)).map(({ key, label, href, group }) => ({ key, label, href, group }));
  const testModes = [testModeEnabled("OTP_TEST_MODE") && "login codes shown on screen", testModeEnabled("PAYMENTS_TEST_MODE") && "test payments"].filter(Boolean);

  return (
    <div className="bg-jaali min-h-dvh bg-[#f7f2e8]">
      <Sidebar items={items} admin={{ name: admin.name, role: admin.role }} />
      <main className="lg:pl-64">
        {/* Royal Darbar Top Command Header */}
        <header className="sticky top-14 z-20 hidden border-b border-gold/40 bg-[#fffdf8]/95 shadow-[0_6px_20px_-14px_rgba(61,8,18,0.28)] backdrop-blur sm:block lg:top-0">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <div className="flex items-center gap-2.5 text-xs">
              <Lotus className="h-4 shrink-0 text-gold" />
              <span className="font-heading font-semibold tracking-[0.18em] text-maroon uppercase">
                Keshora Shahi Treasury
              </span>
              <span className="border border-gold/60 bg-gold-50 px-2.5 py-0.5 font-heading text-[10px] font-semibold tracking-[0.14em] text-maroon uppercase">
                {admin.role}
              </span>
            </div>
            <nav aria-label="Quick Treasury Actions" className="flex flex-wrap items-center gap-2">
              {can(admin.role, "rates") && (
                <Link
                  href="/admin/rates"
                  title="Manage Today's Live Gold & Metal Rates"
                  className={btnCls("gold", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}
                >
                  <Gem className="size-3.5 shrink-0" aria-hidden />
                  <span>Today&apos;s Gold Rates</span>
                </Link>
              )}
              {can(admin.role, "products") && (
                <>
                  <Link
                    href="/admin/products/import"
                    title="Bulk Upload Jewellery Catalogue via Excel (.xlsx) or CSV"
                    className={btnCls("outline", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}
                  >
                    <FileSpreadsheet className="size-3.5 shrink-0" aria-hidden />
                    <span>Bulk Excel Upload</span>
                  </Link>
                  <Link
                    href="/admin/products/new"
                    title="Create a New Hallmarked Jewellery Piece"
                    className={btnCls("primary", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}
                  >
                    <Plus className="size-3.5 shrink-0" aria-hidden />
                    <span>Add New Piece</span>
                  </Link>
                </>
              )}
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                title="Open Public Storefront Website in a New Tab"
                className={btnCls("outline", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}
              >
                <span>View Live Storefront</span>
                <ExternalLink className="size-3.5 shrink-0" aria-hidden />
              </Link>
            </nav>
          </div>
        </header>

        {testModes.length > 0 && (
          <div role="status" className="flex items-center gap-2 border-b border-gold/50 bg-gold-50 px-4 py-2 text-sm text-gold-800 sm:px-8">
            <TriangleAlert className="size-4 shrink-0" />
            <span>
              Test mode is on ({testModes.join(", ")}). Turn it off before taking real orders —{" "}
              {can(admin.role, "settings") ? (
                <Link href="/admin/launch" className="font-semibold text-maroon underline">
                  launch checklist
                </Link>
              ) : (
                "ask the owner"
              )}
              .
            </span>
          </div>
        )}
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-9">{children}</div>
      </main>
    </div>
  );
}
