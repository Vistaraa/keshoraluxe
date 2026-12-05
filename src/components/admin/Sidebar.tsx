"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ExternalLink,
  FileSpreadsheet,
  History,
  Rocket,
  Gem,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  MessageSquareQuote,
  Package,
  Settings,
  FileText,
  BookOpen,
  CircleHelp,
  ShoppingCart,
  CalendarClock,
  Inbox,
  Send,
  Star,
  Tags,
  TicketPercent,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { logout } from "@/lib/admin/actions-common";

const ICONS = {
  dashboard: LayoutDashboard,
  orders: ShoppingCart,
  customers: UserCheck,
  enquiries: Inbox,
  appointments: CalendarClock,
  newsletter: Mail,
  messages: Send,
  pages: FileText,
  journal: BookOpen,
  faq: CircleHelp,
  coupons: TicketPercent,
  rates: Gem,
  products: Package,
  fileSpreadsheet: FileSpreadsheet,
  categories: Tags,
  collections: Layers,
  banners: ImageIcon,
  media: Images,
  testimonials: MessageSquareQuote,
  reviews: Star,
  settings: Settings,
  staff: Users,
  audit: History,
  launch: Rocket,
};

export type NavKey = keyof typeof ICONS;
export interface SideNavItem {
  key: NavKey;
  label: string;
  href: string;
  group?: string;
}

export function Sidebar({ items, admin }: { items: SideNavItem[]; admin: { name: string; role: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const isActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    if (href === "/admin/products") {
      return pathname === "/admin/products" || (pathname.startsWith("/admin/products/") && !pathname.startsWith("/admin/products/import"));
    }
    return pathname.startsWith(href);
  };

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const t = setTimeout(() => closeRef.current?.focus(), 20);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener("keydown", onKey);
      };
    } else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [open]);

  // Group items preserving order
  const groups: { title: string; list: SideNavItem[] }[] = [];
  for (const item of items) {
    const g = item.group ?? "Menu";
    const last = groups[groups.length - 1];
    if (last && last.title === g) last.list.push(item);
    else groups.push({ title: g, list: [item] });
  }

  const nav = (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 flex items-center gap-2 px-3 font-heading text-[11px] font-semibold tracking-[0.16em] text-gold-300/90 uppercase">
            <span>{g.title}</span>
            <span aria-hidden className="h-px flex-1 bg-gold/25" />
          </p>
          <div className="space-y-0.5">
            {g.list.map(({ key, label, href }) => {
              const Icon = ICONS[key];
              const active = isActive(href);
              return (
                <Link
                  key={key}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-3 border px-3 py-2 text-sm transition duration-150",
                    active
                      ? "bg-gold-metal border-gold-200 font-semibold text-maroon-900 shadow-sm"
                      : "border-transparent text-ivory/90 hover:border-gold/25 hover:bg-white/10 hover:text-gold-100",
                    FOCUS_RING,
                  )}
                >
                  <Icon className="size-4.5 shrink-0" strokeWidth={1.6} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-gold/20 p-4 text-sm">
      <Link
        href="/"
        target="_blank"
        className={cn("mb-3 flex min-h-10 items-center gap-2 rounded-md px-2 text-gold-200 transition hover:bg-white/10 hover:text-gold-100", FOCUS_RING)}
      >
        <ExternalLink className="size-4" aria-hidden /> View website
      </Link>
      <div className="border-t border-gold/15 pt-3">
        <p className="font-semibold text-ivory">{admin.name}</p>
        <p className="text-xs text-ivory/80 capitalize">{admin.role.toLowerCase()}</p>
        <form action={logout} className="mt-3">
          <button
            type="submit"
            className={cn(
              "flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-left text-ivory/85 transition hover:bg-white/10 hover:text-gold-100",
              FOCUS_RING,
            )}
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between bg-maroon px-4 lg:hidden">
        <Image src="/brand/wordmark.png" alt="Keshora Luxe" width={720} height={173} className="h-7 w-auto" />
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className={cn("grid size-11 place-items-center rounded-md text-gold-200 hover:bg-white/10", FOCUS_RING)}
          aria-label="Open menu"
        >
          <Menu className="size-6" aria-hidden />
        </button>
      </div>
      <div
        className={cn("fixed inset-0 z-40 bg-black/45 transition lg:hidden", open ? "visible opacity-100" : "invisible opacity-0")}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <aside
        inert={!isDesktop && !open}
        className={cn(
          "bg-jaali-dark fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-gold/35 bg-maroon shadow-xl transition-transform duration-250 ease-[var(--ease-royal)] lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-gold/20 px-5">
          <Link href="/admin" className={FOCUS_RING}>
            <Image src="/brand/wordmark.png" alt="Keshora Luxe" width={720} height={173} className="h-8 w-auto" />
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            className={cn("grid size-11 place-items-center rounded-md text-gold-200 hover:bg-white/10 lg:hidden", FOCUS_RING)}
            aria-label="Close menu"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
