import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Search, User, Heart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame, CornerFlourish, Lotus } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { getCategories, getCollections } from "@/lib/catalog";
import { getStoreSettings } from "@/lib/settings";
import { buildNav, type NavLink } from "./nav";
import { MobileMenu } from "./MobileMenu";
import { localizedPath } from "@/lib/seo";
import { HeaderCartButton } from "@/components/shop/HeaderCartButton";
import { WishlistBadge } from "@/components/shop/WishlistBadge";
import { HeaderSearch } from "./HeaderSearch";
import { MegaMenuItem } from "./MegaMenuItem";
import { HeaderPrimaryLinks, StickyHeaderShell } from "@/components/motion/StickyHeaderChrome";
import { FOCUS_RING, NAV_TOKENS } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";

function MenuColumn({ title, links, locale }: { title: string; links: NavLink[]; locale: string }) {
  return (
    <div>
      <p className="tracking-royal mb-4 flex items-center gap-2 font-heading text-xs font-semibold uppercase text-kumkum">
        <Lotus className="h-3 text-gold" />
        {title}
      </p>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            {/* plain anchor: mega-menu links don't need to hydrate */}
            <a href={localizedPath(locale, l.href)} className={NAV_TOKENS.subLink}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Header() {
  const locale = await getLocale();
  const [tNav, tTicker, tc, categories, collections, store] = await Promise.all([
    getTranslations("Nav"),
    getTranslations("Ticker"),
    getTranslations("Common"),
    getCategories(locale),
    getCollections(locale),
    getStoreSettings(),
  ]);
  const nav = buildNav(categories, collections, tNav);
  const featured = collections.find((c) => c.isFeatured) ?? collections[0];
  const navItem = NAV_TOKENS.desktopLink;

  return (
    <StickyHeaderShell>
      <div className="container-royal grid h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center md:h-20">
        {/* left */}
        <div className="flex items-center gap-2">
          <MobileMenu
            nav={nav}
            labels={{
              menu: tNav("menu"),
              close: tNav("close"),
              categories: tNav("shopByCategory"),
              collections: tNav("shopByCollection"),
              occasions: tNav("shopByOccasion"),
              prices: tNav("shopByPrice"),
              about: tNav("about"),
              contact: tNav("contact"),
              language: tTicker("language"),
              whatsapp: tc("enquireWhatsApp"),
            }}
            whatsapp={store.whatsapp}
          />
          <HeaderSearch placeholder={tNav("searchPlaceholder")} submitLabel={tNav("search")} />
        </div>

        {/* centre: wordmark */}
        <Link id="header-brand-logo" href="/" className={cn("justify-self-center block px-1 py-1", FOCUS_RING)} aria-label="Keshora Luxe — home">
          <Image
            src="/brand/wordmark.png"
            alt="Keshora Luxe"
            width={720}
            height={173}
            priority
            sizes="(min-width: 768px) 240px, 160px"
            className="h-9 w-auto sm:h-11 md:h-14"
          />
        </Link>

        {/* right: icons */}
        <div className="flex items-center justify-end gap-1 text-maroon sm:gap-2">
          <Link
            prefetch={false}
            href="/search"
            aria-label={tNav("search")}
            className={cn("grid size-11 place-items-center transition hover:text-kumkum lg:hidden", FOCUS_RING)}
          >
            <Search className="size-5" strokeWidth={1.5} aria-hidden />
          </Link>
          <Link
            prefetch={false}
            href="/account"
            aria-label={tNav("account")}
            className={cn("hidden size-11 place-items-center transition hover:text-kumkum sm:grid", FOCUS_RING)}
          >
            <User className="size-5" strokeWidth={1.5} aria-hidden />
          </Link>
          <Link
            prefetch={false}
            href="/wishlist"
            aria-label="Wishlist"
            className={cn("relative hidden size-11 place-items-center transition hover:text-kumkum sm:grid", FOCUS_RING)}
          >
            <Heart className="size-5" strokeWidth={1.5} aria-hidden />
            <WishlistBadge />
          </Link>
          <HeaderCartButton label={tNav("cart")} />
        </div>
      </div>

      {/* desktop navigation */}
      <nav className="relative hidden border-t border-line/70 lg:block" aria-label="Main">
        <ul className="container-royal flex items-center justify-center gap-8">
          <MegaMenuItem label={tNav("jewellery")} href="/shop" itemClassName={navItem}>
            <div className="bg-jaali border-y border-line bg-ivory shadow-[var(--shadow-modal)]">
              <div className="container-royal py-5">
                <div className="relative grid grid-cols-[repeat(4,1fr)_1.3fr] gap-10 px-8 py-9">
                  <span aria-hidden className="pointer-events-none absolute inset-0 border border-gold/50" />
                  <span aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
                  <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-10 text-gold" />
                  <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-10 rotate-90 text-gold" />
                  <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-10 rotate-180 text-gold" />
                  <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-10 -rotate-90 text-gold" />
                  <MenuColumn title={tNav("shopByCategory")} links={nav.categories} locale={locale} />
                  <MenuColumn title={tNav("shopByCollection")} links={nav.collections} locale={locale} />
                  <MenuColumn title={tNav("shopByOccasion")} links={nav.occasions} locale={locale} />
                  <MenuColumn title={tNav("shopByPrice")} links={nav.prices} locale={locale} />
                  <div className="flex gap-5 bg-sandal/60 p-5">
                    <ArchFrame className="aspect-[4/5] w-32 shrink-0">
                      {featured?.image && (
                        <Image
                          src={featured.image}
                          alt=""
                          fill
                          sizes="128px"
                          unoptimized={featured.image.endsWith(".svg")}
                          className="object-cover"
                        />
                      )}
                    </ArchFrame>
                    <div className="flex flex-col justify-center">
                      <p className="font-heading text-sm font-semibold uppercase tracking-wider text-maroon">
                        {tNav("featuredTitle")}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-ink-soft">{tNav("featuredText")}</p>
                      <LinkButton
                        href={featured ? `/collections/${featured.slug}` : "/collections"}
                        variant="outline"
                        size="sm"
                        className="mt-4 self-start"
                      >
                        {tNav("collections")}
                      </LinkButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </MegaMenuItem>
          <HeaderPrimaryLinks links={nav.primary} itemClassName={navItem} />
        </ul>
      </nav>
      {/* carved gold band along the bottom of the header */}
      <div aria-hidden className="bg-temple h-2 opacity-60" />
    </StickyHeaderShell>
  );
}
