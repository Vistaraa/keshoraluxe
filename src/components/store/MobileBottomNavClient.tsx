"use client";

import { m } from "framer-motion";
import { Heart, Home, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { CartBadge } from "@/components/shop/CartBadge";
import { WishlistBadge } from "@/components/shop/WishlistBadge";
import { cn } from "@/lib/cn";
import { NAV_TOKENS } from "@/lib/design-tokens";

const ICONS = {
  home: Home,
  shop: LayoutGrid,
  wishlist: Heart,
  cart: ShoppingBag,
  account: User,
} as const;

export interface BottomNavItem {
  key: keyof typeof ICONS;
  href: string;
  label: string;
}

export function MobileBottomNavClient({ items }: { items: BottomNavItem[] }) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/shop") return pathname === "/shop" || pathname.startsWith("/category/") || pathname.startsWith("/collections/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav aria-label="Quick" className={NAV_TOKENS.bottomBar}>
      <ul className="grid grid-cols-5">
        {items.map(({ key, href, label }) => {
          const Icon = ICONS[key];
          const active = isActive(href);
          return (
            <li key={href}>
              <Link
                prefetch={false}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  NAV_TOKENS.bottomItem,
                  active ? "font-semibold text-gold-100" : "text-gold-200/85 hover:text-gold-100",
                )}
              >
                {active && (
                  <m.span
                    aria-hidden
                    layoutId="mobile-nav-crest"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-x-4 top-0 h-0.5 bg-gold-300 shadow-[0_0_8px_rgba(230,195,106,0.75)]"
                  />
                )}
                <m.span whileTap={{ scale: 0.9 }} className="relative">
                  <Icon className="size-5" strokeWidth={active ? 2 : 1.5} aria-hidden />
                  {key === "cart" && <CartBadge className="-top-1.5 -right-2.5" />}
                  {key === "wishlist" && <WishlistBadge className="-top-1.5 -right-2.5" />}
                </m.span>
                <span className="max-w-full truncate text-xs leading-none">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
