import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { localizedPath } from "@/lib/seo";
import { OrnamentDivider, PalaceSkyline } from "@/components/royal";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { getCategories } from "@/lib/catalog";
import { getStoreSettings } from "@/lib/settings";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="tracking-royal font-heading text-xs font-semibold uppercase text-gold-300">{title}</h2>
      <span aria-hidden className="mt-2.5 mb-4 block h-px w-8 bg-gold/55" />
      {children}
    </div>
  );
}

const linkCls = cn(
  "inline-flex min-h-8 items-center text-sm text-ivory/85 transition hover:text-gold-200",
  FOCUS_RING,
);

function SocialIcon({ href, label, d }: { href: string; label: string; d: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={cn(
        "grid size-11 place-items-center rounded-full border border-gold/45 text-gold-200 transition hover:bg-gold hover:text-maroon-900",
        FOCUS_RING,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
        <path d={d} />
      </svg>
    </a>
  );
}

const ICONS = {
  instagram:
    "M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2Zm0 4.7a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2Zm0 8.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6Zm5.3-9.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z",
  facebook:
    "M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4Z",
  youtube:
    "M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2C.5 9.1.5 12 .5 12s0 2.9.5 4.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-4.8.5-4.8s0-2.9-.5-4.8ZM9.7 15.5v-7l6 3.5-6 3.5Z",
};

export async function Footer() {
  const locale = await getLocale();
  const [t, tTicker, categories, store] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Ticker"),
    getCategories(locale),
    getStoreSettings(),
  ]);
  const href = (path: string) => localizedPath(locale, path);

  const socials = [
    { href: store.instagram, label: "Instagram", d: ICONS.instagram },
    { href: store.facebook, label: "Facebook", d: ICONS.facebook },
    { href: store.youtube, label: "YouTube", d: ICONS.youtube },
  ].filter((s) => s.href);

  return (
    <footer className="defer-render text-ivory [contain-intrinsic-size:auto_560px]">
      {/* Transparent outer footer keeps the palace skyline crisp against the ivory page */}
      <PalaceSkyline />

      <div className="bg-jaali-dark bg-maroon pt-6">
        <div aria-hidden className="container-royal">
          <div className="rule-double opacity-60" />
        </div>

        {/* Classic 5-column horizontal layout */}
        <div className="container-royal grid items-start gap-x-8 gap-y-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr_1.35fr]">
          {/* Column 1: Royal crest, motto, socials & language */}
          <div className="sm:col-span-2 lg:col-span-1">
            <a href={href("/")} className={cn("inline-block", FOCUS_RING)} aria-label="Keshora Luxe">
              <Image src="/brand/logo-full.png" alt="Keshora Luxe" width={640} height={553} sizes="140px" className="h-24 w-auto sm:h-28" />
            </a>
            <p className="mt-4 max-w-xs font-display text-base leading-relaxed text-gold-100/90 italic">
              {t("tagline")}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {socials.map((s) => (
                <SocialIcon key={s.label} {...s} />
              ))}
              <div className="inline-flex min-h-9 items-center border-b border-gold/40 pb-0.5 text-xs text-gold-200">
                <LanguageSwitcher label={tTicker("language")} />
              </div>
            </div>
          </div>

          {/* Column 2: Shop (7 balanced links) */}
          <Column title={t("shop")}>
            <ul className="space-y-1">
              {categories.slice(0, 5).map((c) => (
                <li key={c.slug}>
                  <a href={href(`/category/${c.slug}`)} className={linkCls}>
                    {c.name}
                  </a>
                </li>
              ))}
              <li>
                <a href={href("/custom-jewellery")} className={linkCls}>
                  Custom Karigari Studio
                </a>
              </li>
              <li>
                <a href={href("/gifts")} className={linkCls}>
                  Gift Guide &amp; Shagun Cards
                </a>
              </li>
              <li>
                <a href={href("/gold-rate")} className={linkCls}>
                  {t("goldRate")}
                </a>
              </li>
            </ul>
          </Column>

          {/* Column 3: Client Care (7 balanced links) */}
          <Column title={t("care")}>
            <ul className="space-y-1">
              <li><a href={href("/appointment")} className={linkCls}>{t("bookVisit")}</a></li>
              <li><a href={href("/track")} className={linkCls}>{t("trackOrder")}</a></li>
              <li><a href={href("/about")} className={linkCls}>{t("aboutUs")}</a></li>
              <li><a href={href("/journal")} className={linkCls}>{t("journal")}</a></li>
              <li><a href={href("/size-guide")} className={linkCls}>{t("sizeGuide")}</a></li>
              <li><a href={href("/jewellery-care")} className={linkCls}>{t("jewelleryCare")}</a></li>
              <li><a href={href("/faq")} className={linkCls}>{t("faq")}</a></li>
            </ul>
          </Column>

          {/* Column 4: Policies (7 balanced links) */}
          <Column title={t("policies")}>
            <ul className="space-y-1">
              <li><a href={href("/certification")} className={linkCls}>{t("certification")}</a></li>
              <li><a href={href("/policies/shipping")} className={linkCls}>{t("shipping")}</a></li>
              <li><a href={href("/policies/returns")} className={linkCls}>{t("returns")}</a></li>
              <li><a href={href("/policies/buyback")} className={linkCls}>{t("buyback")}</a></li>
              <li><a href={href("/policies/cancellation")} className={linkCls}>{t("cancellation")}</a></li>
              <li><a href={href("/policies/privacy")} className={linkCls}>{t("privacy")}</a></li>
              <li><a href={href("/policies/terms")} className={linkCls}>{t("terms")}</a></li>
            </ul>
          </Column>

          {/* Column 5: Visit & Concierge */}
          <Column title={t("visit")}>
            <ul className="space-y-2.5 text-sm text-ivory/85">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" strokeWidth={1.5} aria-hidden />
                {store.address ? (
                  store.mapUrl ? (
                    <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>
                      <span className="whitespace-pre-line">{store.address}</span>
                    </a>
                  ) : (
                    <span className="whitespace-pre-line">{store.address}</span>
                  )
                ) : (
                  <span className="leading-relaxed">{t("conciergeNote")}</span>
                )}
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-gold-300" strokeWidth={1.5} aria-hidden />
                <span>{store.hours || t("hours")}</span>
              </li>
              {store.phone && (
                <li>
                  <a href={`tel:${store.phone.replace(/[^\d+]/g, "")}`} className={cn("flex items-center gap-3", linkCls)}>
                    <Phone className="size-4 shrink-0 text-gold-300" strokeWidth={1.5} aria-hidden />
                    <span className="tabular-nums">{store.phone}</span>
                  </a>
                </li>
              )}
              {store.whatsapp && (
                <li>
                  <a
                    href={`https://wa.me/${store.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn("flex items-center gap-3", linkCls)}
                  >
                    <MessageCircle className="size-4 shrink-0 text-gold-300" strokeWidth={1.5} aria-hidden />
                    <span>WhatsApp</span>
                  </a>
                </li>
              )}
              {store.email && (
                <li>
                  <a href={`mailto:${store.email}`} className={cn("flex items-center gap-3", linkCls)}>
                    <Mail className="size-4 shrink-0 text-gold-300" strokeWidth={1.5} aria-hidden />
                    <span>{store.email}</span>
                  </a>
                </li>
              )}
            </ul>

            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <a
                href={href("/appointment")}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 font-heading text-xs tracking-[0.14em] text-gold-200 uppercase transition hover:gap-2.5 hover:text-gold-100",
                  FOCUS_RING,
                )}
              >
                {t("bookVisit")} <ArrowRight className="size-3.5" aria-hidden />
              </a>
              <a
                href={href("/contact")}
                className={cn(
                  "inline-flex min-h-9 items-center font-heading text-xs tracking-[0.14em] text-ivory/85 uppercase transition hover:text-gold-200",
                  FOCUS_RING,
                )}
              >
                {t("contactUs")}
              </a>
            </div>
          </Column>
        </div>

        <OrnamentDivider tone="light" className="opacity-65" />

        {/* Quiet classic colophon */}
        <div className="container-royal flex flex-col items-center justify-between gap-3 py-5 text-center text-xs text-ivory/80 sm:flex-row sm:text-left">
          <p>
            © {new Date().getFullYear()} {store.legalName || "Keshora Luxe"}. {t("rights")}
            {store.gstin && <span className="block sm:inline sm:pl-3 tabular-nums">GSTIN {store.gstin}</span>}
            {store.bisLicence && <span className="block sm:inline sm:pl-3 tabular-nums">BIS {store.bisLicence}</span>}
          </p>
          <p>{t("secure")}</p>
        </div>
      </div>

      {/* Bottom temple trim + mobile bottom-nav safe clearance */}
      <div className="bg-maroon-950 pb-16 lg:pb-0">
        <div className="bg-temple h-3" />
      </div>
    </footer>
  );
}
