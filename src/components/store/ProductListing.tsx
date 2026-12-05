import { getLocale, getTranslations } from "next-intl/server";
import { Check, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CornerFlourish, Lotus, OrnamentDivider } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { getCategories, getCollections, getPurityOptions, getStoneOptions, listProducts, type ListFilters } from "@/lib/catalog";
import { hrefWith, PRICE_BUCKETS, WEIGHT_BUCKETS, type SearchParams } from "@/lib/filters";
import { PURITY_LABEL } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { FilterDrawer } from "./FilterDrawer";
import { ProductCard } from "./ProductCard";
import { SortSelect } from "./SortSelect";

interface Props {
  /** Path of the current page, without locale (e.g. "/shop", "/category/rings"). */
  path: string;
  searchParams: SearchParams;
  filters: ListFilters;
  /** The page itself fixes this facet, so hide it from the sidebar. */
  lock?: "category" | "collection";
  activeCategory?: string;
  /** Render the royal Darbar category & collection chamber ribbon above the gallery. */
  showRoyalRibbon?: boolean;
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-line/85 py-4 last:border-b-0">
      <h2 className="tracking-royal mb-2.5 flex items-center gap-2 font-heading text-xs font-semibold text-kumkum uppercase">
        <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-gold" />
        {title}
      </h2>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        scroll={false}
        aria-current={active || undefined}
        className={cn(
          "flex min-h-10 items-center gap-2.5 py-1.5 text-sm transition",
          active ? "font-semibold text-maroon" : "text-ink-soft hover:text-maroon",
          FOCUS_RING,
        )}
      >
        <span
          className={cn(
            "grid size-4 shrink-0 place-items-center border",
            active ? "border-maroon bg-maroon text-gold-200" : "border-gold/70",
          )}
        >
          {active && <Check className="size-3" strokeWidth={3} aria-hidden />}
        </span>
        {children}
      </Link>
    </li>
  );
}

export async function ProductListing({ path, searchParams: sp, filters, lock, activeCategory, showRoyalRibbon = false }: Props) {
  const locale = await getLocale();
  const [t, tNav, tProd, tStone, result, categories, collections, purities, stones] = await Promise.all([
    getTranslations("Shop"),
    getTranslations("Nav"),
    getTranslations("Product"),
    getTranslations("Stone"),
    listProducts(filters, locale),
    getCategories(locale),
    getCollections(locale),
    getPurityOptions(),
    getStoneOptions(),
  ]);

  // Category links navigate between category pages, keeping the other filters.
  const keep = (extra: Record<string, string | null> = {}) => hrefWith("", sp, { ...extra });
  const purityList = filters.purity ?? [];
  const colourList = filters.colour ?? [];
  const stoneList = filters.stone ?? [];
  const genderList = filters.gender ?? [];

  const toggleCsv = (key: "purity" | "colour" | "stone" | "gender", list: readonly string[], val: string) => {
    const next = list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
    return hrefWith(path, sp, { [key]: next.length ? next.join(",") : null });
  };
  const togglePurity = (p: string) => toggleCsv("purity", purityList, p);

  const activeCount =
    (filters.ready ? 1 : 0) +
    (filters.collection && lock !== "collection" ? 1 : 0) +
    (filters.occasion ? 1 : 0) +
    purityList.length +
    colourList.length +
    stoneList.length +
    genderList.length +
    (filters.weight ? 1 : 0) +
    (filters.min != null || filters.max != null ? 1 : 0);

  const clearHref = hrefWith(path, sp, {
    ready: null,
    collection: lock === "collection" ? (filters.collection ?? null) : null,
    occasion: null,
    purity: null,
    colour: null,
    stone: null,
    gender: null,
    weight: null,
    min: null,
    max: null,
  });

  // Active filter chips above the grid
  const chips: { label: string; href: string }[] = [];
  if (filters.ready) {
    chips.push({ label: t("readyToShip"), href: hrefWith(path, sp, { ready: null }) });
  }
  if (filters.collection && lock !== "collection") {
    const col = collections.find((c) => c.slug === filters.collection);
    chips.push({ label: col?.name ?? filters.collection, href: hrefWith(path, sp, { collection: null }) });
  }
  if (filters.occasion) {
    chips.push({ label: tNav(`occasion.${filters.occasion}`), href: hrefWith(path, sp, { occasion: null }) });
  }
  for (const p of purityList) {
    chips.push({ label: PURITY_LABEL[p], href: togglePurity(p) });
  }
  for (const c of colourList) {
    chips.push({ label: tProd(`colours.${c}`), href: toggleCsv("colour", colourList, c) });
  }
  for (const s of stoneList) {
    chips.push({ label: tStone(s), href: toggleCsv("stone", stoneList, s) });
  }
  for (const g of genderList) {
    chips.push({ label: t(`genders.${g}`), href: toggleCsv("gender", genderList, g) });
  }
  if (filters.weight) {
    chips.push({ label: t(`weights.${filters.weight}`), href: hrefWith(path, sp, { weight: null }) });
  }
  if (filters.min != null || filters.max != null) {
    const bucket = PRICE_BUCKETS.find((b) => (filters.min ?? null) === b.min && (filters.max ?? null) === b.max);
    chips.push({
      label: bucket ? tNav(`price.${bucket.key}`) : `₹${filters.min ?? 0}–₹${filters.max ?? "∞"}`,
      href: hrefWith(path, sp, { min: null, max: null }),
    });
  }

  const sidebar = (
    <div>
      <FilterGroup title={t("readyToShip")}>
        <FilterLink
          href={hrefWith(path, sp, { ready: filters.ready ? null : "1" })}
          active={Boolean(filters.ready)}
        >
          {t("readyToShip")}
        </FilterLink>
      </FilterGroup>
      {lock !== "category" && (
        <FilterGroup title={t("category")}>
          <FilterLink href={`/shop${keep()}`} active={!activeCategory}>
            {t("all")}
          </FilterLink>
          {categories.map((c) => (
            <FilterLink key={c.slug} href={`/category/${c.slug}${keep()}`} active={activeCategory === c.slug}>
              {c.name} <span className="text-xs text-ink-soft">({c.count})</span>
            </FilterLink>
          ))}
        </FilterGroup>
      )}
      {lock !== "collection" && (
        <FilterGroup title={t("collection")}>
          {collections.map((c) => (
            <FilterLink
              key={c.slug}
              href={hrefWith(path, sp, { collection: filters.collection === c.slug ? null : c.slug })}
              active={filters.collection === c.slug}
            >
              {c.name}
            </FilterLink>
          ))}
        </FilterGroup>
      )}
      <FilterGroup title={t("occasion")}>
        {(["wedding", "engagement", "festive", "daily", "gifting"] as const).map((o) => (
          <FilterLink
            key={o}
            href={hrefWith(path, sp, { occasion: filters.occasion === o ? null : o })}
            active={filters.occasion === o}
          >
            {tNav(`occasion.${o}`)}
          </FilterLink>
        ))}
      </FilterGroup>
      <FilterGroup title={t("purity")}>
        {purities.map((p) => (
          <FilterLink key={p} href={togglePurity(p)} active={purityList.includes(p)}>
            {PURITY_LABEL[p]}
          </FilterLink>
        ))}
      </FilterGroup>
      <FilterGroup title={t("colour")}>
        {(["YELLOW", "ROSE", "WHITE", "TWO_TONE"] as const).map((c) => (
          <FilterLink key={c} href={toggleCsv("colour", colourList, c)} active={colourList.includes(c)}>
            {tProd(`colours.${c}`)}
          </FilterLink>
        ))}
      </FilterGroup>
      {stones.length > 0 && (
        <FilterGroup title={t("stoneCraft")}>
          {stones.map((s) => (
            <FilterLink key={s} href={toggleCsv("stone", stoneList, s)} active={stoneList.includes(s)}>
              <span className="capitalize">{tStone(s)}</span>
            </FilterLink>
          ))}
        </FilterGroup>
      )}
      <FilterGroup title={t("weight")}>
        {WEIGHT_BUCKETS.map((w) => {
          const active = filters.weight === w.key;
          return (
            <FilterLink key={w.key} href={hrefWith(path, sp, { weight: active ? null : w.key })} active={active}>
              {t(`weights.${w.key}`)}
            </FilterLink>
          );
        })}
      </FilterGroup>
      <FilterGroup title={t("gender")}>
        {(["WOMEN", "MEN", "KIDS", "UNISEX"] as const).map((g) => (
          <FilterLink key={g} href={toggleCsv("gender", genderList, g)} active={genderList.includes(g)}>
            {t(`genders.${g}`)}
          </FilterLink>
        ))}
      </FilterGroup>
      <FilterGroup title={t("price")}>
        {PRICE_BUCKETS.map((b) => {
          const active = (filters.min ?? null) === b.min && (filters.max ?? null) === b.max;
          return (
            <FilterLink
              key={b.key}
              href={hrefWith(path, sp, active ? { min: null, max: null } : { min: b.min?.toString() ?? null, max: b.max?.toString() ?? null })}
              active={active}
            >
              {tNav(`price.${b.key}`)}
            </FilterLink>
          );
        })}
      </FilterGroup>
      {activeCount > 0 && (
        <Link
          href={clearHref}
          scroll={false}
          className={cn("mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm text-kumkum underline-offset-4 hover:underline", FOCUS_RING)}
        >
          <X className="size-3.5" aria-hidden /> {t("clear")}
        </Link>
      )}
    </div>
  );

  const sortOptions = [
    { value: "featured", label: t("sortFeatured") },
    { value: "new", label: t("sortNew") },
    { value: "price-asc", label: t("sortPriceAsc") },
    { value: "price-desc", label: t("sortPriceDesc") },
  ];

  return (
    <div className="container-royal py-10 lg:py-14">
      {showRoyalRibbon && (
        <div className="bg-jaali relative mb-8 border border-gold/55 bg-ivory-dark/85 px-3 py-3 shadow-[var(--shadow-card)] sm:mb-10 sm:px-5">
          <div aria-hidden className="pointer-events-none absolute inset-[4px] border border-gold/25" />
          <div className="scrollbar-none relative flex items-center gap-2 overflow-x-auto py-0.5">
            <Link
              href="/shop"
              className={cn(
                "tracking-royal shrink-0 border px-4 py-2 font-heading text-[11px] uppercase transition",
                !activeCategory && !filters.collection
                  ? "border-gold bg-maroon text-gold-100 shadow-sm"
                  : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/60",
                FOCUS_RING,
              )}
            >
              {t("all")}
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}${keep()}`}
                className={cn(
                  "shrink-0 border border-gold/40 bg-ivory/95 px-3.5 py-2 font-display text-[15px] font-medium text-maroon transition hover:border-gold hover:bg-sandal/70 hover:text-kumkum",
                  FOCUS_RING,
                )}
              >
                {c.name} <span className="ml-1 text-xs text-gold-text tabular-nums">({c.count})</span>
              </Link>
            ))}
            <span aria-hidden className="mx-1 size-1.5 shrink-0 rotate-45 bg-gold/70" />
            {collections.map((c) => {
              const active = filters.collection === c.slug;
              return (
                <Link
                  key={c.slug}
                  href={hrefWith(path, sp, { collection: active ? null : c.slug })}
                  scroll={false}
                  className={cn(
                    "shrink-0 border px-3.5 py-2 font-display text-[15px] italic transition",
                    active
                      ? "border-gold bg-kumkum text-gold-100 shadow-sm"
                      : "border-gold/45 bg-sandal/40 text-kumkum hover:border-gold hover:bg-sandal/80",
                    FOCUS_RING,
                  )}
                >
                  {c.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[264px_1fr]">
        {/* desktop Royal Darbar Ledger sidebar */}
        <aside className="hidden lg:block" aria-label={t("filters")}>
          <div className="bg-jaali sticky top-24 border border-gold/55 bg-ivory-dark/85 p-5 shadow-[var(--shadow-card)]">
            <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />
            <p className="tracking-royal relative flex items-center gap-2 border-b border-gold/70 pb-3.5 font-heading text-xs font-semibold text-maroon uppercase">
              <Lotus className="h-3.5 shrink-0 text-gold" />
              {t("filters")}
            </p>
            <div className="relative">{sidebar}</div>
          </div>
        </aside>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-gold/55 bg-ivory-dark/65 px-4 py-3">
            <div className="flex w-full items-center gap-3 lg:hidden">
              <FilterDrawer label={t("filters")} closeLabel={tNav("close")} applyLabel={t("apply")} activeCount={activeCount}>
                {sidebar}
              </FilterDrawer>
              <SortSelect label={t("sort")} options={sortOptions} />
            </div>
            <p className="flex items-center gap-2 font-display text-lg font-medium text-maroon italic">
              <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
              {t("results", { count: result.total })}
            </p>
            <div className="hidden lg:block">
              <SortSelect label={t("sort")} options={sortOptions} />
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2" aria-label={t("filters")}>
              {chips.map((c) => (
                <Link
                  key={c.label}
                  href={c.href}
                  scroll={false}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1.5 border border-gold/65 bg-ivory-dark px-3 py-1 font-heading text-[11px] font-semibold tracking-wider text-maroon uppercase transition hover:border-kumkum hover:bg-sandal",
                    FOCUS_RING,
                  )}
                >
                  <span>{c.label}</span>
                  <X className="size-3.5 text-kumkum" aria-hidden />
                </Link>
              ))}
              <Link
                href={clearHref}
                scroll={false}
                className={cn("inline-flex min-h-9 items-center px-2 text-xs font-semibold text-kumkum underline-offset-4 hover:underline", FOCUS_RING)}
              >
                {t("clear")}
              </Link>
            </div>
          )}

          {result.items.length === 0 ? (
            <div className="mt-8 border border-gold/45 bg-ivory-dark/70 px-6 py-20 text-center">
              <p className="font-display text-2xl text-maroon italic">{t("empty")}</p>
              <OrnamentDivider className="mt-4" />
              <LinkButton href={path} variant="outline" className="mt-6">
                {t("emptyCta")}
              </LinkButton>
            </div>
          ) : (
            <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 xl:grid-cols-3">
              {result.items.map((p, i) => (
                <li key={p.slug}>
                  {/* first row is above the fold: load immediately */}
                  <div className="animate-fade-up h-full" style={{ animationDelay: `${Math.min(i, 5) * 55}ms` }}>
                    <ProductCard product={p} priority={i < 2} />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {result.pages > 1 && (
            <nav className="mt-14 flex items-center justify-center gap-4 border-t border-gold/45 pt-8 text-sm" aria-label="Pagination">
              {result.page > 1 ? (
                <LinkButton href={hrefWith(path, sp, { page: String(result.page - 1) })} variant="outline" size="sm">
                  {t("prev")}
                </LinkButton>
              ) : (
                <span />
              )}
              <span className="flex items-center gap-2 font-heading text-xs tracking-wider text-maroon uppercase tabular-nums">
                <span aria-hidden className="size-1 rotate-45 bg-gold" />
                {t("pageOf", { page: result.page, pages: result.pages })}
                <span aria-hidden className="size-1 rotate-45 bg-gold" />
              </span>
              {result.page < result.pages && (
                <LinkButton href={hrefWith(path, sp, { page: String(result.page + 1) })} variant="outline" size="sm">
                  {t("next")}
                </LinkButton>
              )}
            </nav>
          )}

          {/* Editorial Craft & Hallmarking Buying Guide Footer */}
          <section className="mt-16 border border-gold/45 bg-ivory-dark/70 p-6 sm:p-8">
            <h2 className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
              <Lotus className="h-3.5 text-gold" /> {t("royalPledgeEyebrow")} — {t("royalPledgeTitle")}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-soft">{t("royalPledgeBody")}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <details className="border border-gold/35 bg-ivory px-4 py-3 text-sm">
                <summary className="cursor-pointer font-heading text-xs font-semibold tracking-wider text-maroon uppercase">
                  {t("royalBadge1")}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  Every gold piece is stamped with a 6-digit BIS HUID code verifiable independently inside the official BIS Care app.
                </p>
              </details>
              <details className="border border-gold/35 bg-ivory px-4 py-3 text-sm">
                <summary className="cursor-pointer font-heading text-xs font-semibold tracking-wider text-maroon uppercase">
                  {t("royalBadge2")}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  Net gold weight excludes wax, lac, kundan, polki, and gemstones — you pay gold rate strictly on pure net gold weight.
                </p>
              </details>
              <details className="border border-gold/35 bg-ivory px-4 py-3 text-sm">
                <summary className="cursor-pointer font-heading text-xs font-semibold tracking-wider text-maroon uppercase">
                  {t("royalBadge3")}
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">
                  Compare pieces side-by-side using the Compare toggle on each card or customize sizing and engraving right on the piece page.
                </p>
              </details>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
