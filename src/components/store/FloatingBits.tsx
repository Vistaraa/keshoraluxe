import { getTranslations } from "next-intl/server";
import { getStoreSettings } from "@/lib/settings";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { MobileBottomNavClient, type BottomNavItem } from "./MobileBottomNavClient";

const WHATSAPP_PATH =
  "M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3ZM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8Zm8.4-18.2A11.8 11.8 0 0 0 1.7 17.8L0 24l6.3-1.7a11.8 11.8 0 0 0 5.7 1.4A11.8 11.8 0 0 0 20.4 3.6Z";

export async function WhatsAppFloat() {
  const [t, store] = await Promise.all([getTranslations("Common"), getStoreSettings()]);
  if (!store.whatsapp) return null;
  return (
    <a
      href={`https://wa.me/${store.whatsapp}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("enquireWhatsApp")}
      className={cn(
        "group fixed right-4 bottom-20 z-40 hidden items-center rounded-full bg-[#157a40] p-3.5 text-white shadow-[0_8px_24px_-6px_rgba(0,0,0,.35)] ring-2 ring-gold-300/70 transition-transform duration-300 ease-[var(--ease-royal)] hover:scale-105 lg:bottom-6 lg:flex",
        FOCUS_RING,
      )}
    >
      <span
        aria-hidden
        className="motion-safe:animate-ping pointer-events-none absolute -inset-1 -z-10 rounded-full bg-gold-300/20"
      />
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor" aria-hidden>
        <path d={WHATSAPP_PATH} />
      </svg>
      <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-300 ease-[var(--ease-royal)] group-hover:grid-cols-[1fr]">
        <span className="overflow-hidden pl-0 text-sm font-semibold whitespace-nowrap opacity-0 transition-[opacity,padding] duration-300 ease-[var(--ease-royal)] group-hover:pl-2 group-hover:opacity-100">
          {t("enquireWhatsApp")}
        </span>
      </span>
    </a>
  );
}

export async function MobileBottomNav() {
  const tNav = await getTranslations("Nav");
  const tc = await getTranslations("Common");
  const items: BottomNavItem[] = [
    { key: "home", href: "/", label: tNav("home") },
    { key: "shop", href: "/shop", label: tNav("jewellery") },
    { key: "wishlist", href: "/wishlist", label: tc("wishlist") },
    { key: "cart", href: "/cart", label: tNav("cart") },
    { key: "account", href: "/account", label: tNav("account") },
  ];
  return <MobileBottomNavClient items={items} />;
}
