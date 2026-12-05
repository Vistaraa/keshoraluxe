"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ChevronDown, Menu, MessageCircle, X } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { localizedPath } from "@/lib/seo";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { NavData, NavLink } from "./nav";

interface Labels {
  menu: string;
  close: string;
  categories: string;
  collections: string;
  occasions: string;
  prices: string;
  about: string;
  contact: string;
  language: string;
  whatsapp: string;
}

function Group({ title, links, open = false }: { title: string; links: NavLink[]; open?: boolean }) {
  const locale = useLocale();
  return (
    <details className="group border-b border-gold/20" open={open}>
      <summary
        className={cn(
          "tracking-royal flex min-h-12 cursor-pointer list-none items-center justify-between py-3 font-heading text-sm uppercase text-gold-200",
          FOCUS_RING,
        )}
      >
        {title}
        <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="space-y-1 pb-4 pl-1">
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={localizedPath(locale, l.href)}
              className={cn("flex min-h-10 items-center text-[15px] text-ivory/90 transition hover:text-gold-200", FOCUS_RING)}
            >
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function MobileMenu({ nav, labels, whatsapp }: { nav: NavData; labels: Labels; whatsapp?: string }) {
  const [open, setOpen] = useState(false);
  // Build the drawer's ~100 elements only once it's first opened (keeps page load light).
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const pathname = usePathname();
  const locale = useLocale();
  const href = (path: string) => localizedPath(locale, path);

  // Close when navigating
  useEffect(() => setOpen(false), [pathname]);

  // Body scroll lock, Escape handling & focus management
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      wasOpen.current = true;
      const focusTimer = setTimeout(() => closeRef.current?.focus(), 20);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        clearTimeout(focusTimer);
        window.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
      };
    } else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleOpen = () => {
    if (!mounted) {
      setMounted(true);
      requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleOpen}
        className={cn(
          "grid size-11 place-items-center border border-gold/45 bg-ivory/80 text-maroon transition hover:border-gold hover:bg-sandal/50 lg:hidden",
          FOCUS_RING,
        )}
        aria-label={labels.menu}
        aria-expanded={open}
      >
        <Menu className="size-5" strokeWidth={1.6} aria-hidden />
      </button>

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className={cn(
                "fixed inset-0 z-[70] bg-maroon-950/65 backdrop-blur-xs transition duration-300 lg:hidden",
                open ? "visible opacity-100" : "pointer-events-none invisible opacity-0",
              )}
              onClick={() => setOpen(false)}
              aria-hidden
            />
            <aside
              role="dialog"
              aria-modal={open || undefined}
              className={cn(
                "bg-jaali-dark fixed inset-y-0 left-0 z-[70] flex w-[86%] max-w-sm flex-col border-r border-gold/55 bg-maroon shadow-[var(--shadow-modal)] transition-transform duration-300 ease-[var(--ease-royal)] lg:hidden",
                open ? "translate-x-0" : "-translate-x-full",
              )}
              aria-label={labels.menu}
              inert={!open}
            >
              <div className="flex items-center justify-between border-b border-gold/25 px-5 py-3.5">
                <Image src="/brand/wordmark.png" alt="Keshora Luxe" width={720} height={173} sizes="140px" className="h-8 w-auto" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className={cn("grid size-11 place-items-center border border-gold/40 text-gold-200 transition hover:bg-maroon-950/60 hover:text-gold-100", FOCUS_RING)}
                  aria-label={labels.close}
                >
                  <X className="size-5" strokeWidth={1.6} aria-hidden />
                </button>
              </div>
              <div aria-hidden className="bg-temple h-3 shrink-0 bg-maroon-950 opacity-85" />
              <div className="flex-1 overflow-y-auto px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <ul className="border-b border-gold/20 py-2">
                  {nav.primary.map((l) => (
                    <li key={l.href}>
                      <a
                        href={href(l.href)}
                        className={cn(
                          "tracking-royal flex min-h-11 items-center font-heading text-sm uppercase text-gold-100 hover:text-gold-200",
                          FOCUS_RING,
                        )}
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <Group title={labels.categories} links={nav.categories} open />
                <Group title={labels.collections} links={nav.collections} />
                <Group title={labels.occasions} links={nav.occasions} />
                <Group title={labels.prices} links={nav.prices} />
                <div className="flex items-center gap-6 py-5 text-sm text-ivory/90">
                  <a href={href("/about")} className={cn("min-h-10 inline-flex items-center py-2 hover:text-gold-200", FOCUS_RING)}>
                    {labels.about}
                  </a>
                  <a href={href("/contact")} className={cn("min-h-10 inline-flex items-center py-2 hover:text-gold-200", FOCUS_RING)}>
                    {labels.contact}
                  </a>
                  <LanguageSwitcher label={labels.language} className="ml-auto text-gold-200" />
                </div>
                {whatsapp && (
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "mb-5 flex min-h-11 items-center justify-center gap-2 border border-gold/30 bg-[#157a40] px-4 font-heading text-xs tracking-[0.14em] text-white uppercase transition hover:bg-[#116434]",
                      FOCUS_RING,
                    )}
                  >
                    <MessageCircle className="size-4" aria-hidden /> {labels.whatsapp}
                  </a>
                )}
              </div>
              <div className="bg-temple h-3 shrink-0 opacity-70" />
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}
