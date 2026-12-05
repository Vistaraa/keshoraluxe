"use client";

import { useState } from "react";
import { m, useMotionValueEvent, useScroll, useSpring } from "framer-motion";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FOCUS_RING, NAV_TOKENS } from "@/lib/design-tokens";

/** Sticky header shell that deepens backdrop elevation on scroll and renders a live gold scroll-progress gauge. */
export function StickyHeaderShell({ children }: { children: React.ReactNode }) {
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });

  useMotionValueEvent(scrollY, "change", (y) => {
    const next = y > 24;
    if (next !== scrolled) setScrolled(next);
  });

  return (
    <header
      className={cn(
        NAV_TOKENS.stickyHeader,
        "transition-shadow duration-300",
        scrolled && "shadow-[0_12px_32px_-18px_rgba(44,5,12,0.45)] border-gold/45",
      )}
    >
      {children}
      <m.div
        aria-hidden
        style={{ scaleX }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-gold-600 via-gold-200 to-gold-600 opacity-90"
      />
    </header>
  );
}

/** Desktop primary navigation links with shared `layoutId` royal gold indicator across active & hovered states. */
export function HeaderPrimaryLinks({
  links,
  itemClassName,
}: {
  links: { label: string; href: string }[];
  itemClassName: string;
}) {
  const pathname = usePathname();
  const [hovered, setHovered] = useState<string | null>(null);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeHref = links.find((l) => isActive(l.href))?.href ?? null;
  const indicatorTarget = hovered ?? activeHref;

  return (
    <>
      {links.map((l) => {
        const current = isActive(l.href);
        const showBar = indicatorTarget === l.href;
        return (
          <li
            key={l.href}
            className="relative"
            onMouseEnter={() => setHovered(l.href)}
            onMouseLeave={() => setHovered(null)}
          >
            <Link
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={cn(itemClassName, current && "text-kumkum font-semibold", FOCUS_RING)}
            >
              {l.label}
            </Link>
            {showBar && (
              <m.span
                aria-hidden
                layoutId="desktop-nav-gold-rail"
                transition={{ type: "spring", stiffness: 360, damping: 32 }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-gold-600 to-transparent"
              />
            )}
          </li>
        );
      })}
    </>
  );
}
