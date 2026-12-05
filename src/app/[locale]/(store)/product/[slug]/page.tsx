import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, BadgeCheck, CalendarHeart, Clock, Crown, Repeat, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CornerFlourish, Lotus, MandalaBand, OrnamentDivider, SectionHeading } from "@/components/royal";
import { buttonClass, LinkButton } from "@/components/ui/Button";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { DeliveryCheck } from "@/components/shop/DeliveryCheck";
import { Breadcrumbs } from "@/components/store/PageHeader";
import { DropHintButton } from "@/components/store/DropHintButton";
import { EmiPlansModal } from "@/components/store/EmiPlansModal";
import { PackagingShowcase } from "@/components/store/PackagingShowcase";
import { PdpPurchaseActions } from "@/components/store/PdpPurchaseActions";
import { PriceBreakupTable } from "@/components/store/PriceBreakupTable";
import { ProductCard } from "@/components/store/ProductCard";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductReviews } from "@/components/store/ProductReviews";
import { getProduct, getRates, getRelated, type ProductDetail } from "@/lib/catalog";
import { db } from "@/lib/db";
import { estimateEmi, formatINR, PURITY_LABEL } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { getStoreSettings } from "@/lib/settings";

type Props = { params: Promise<{ locale: string; slug: string }> };

// Cached and revalidated via revalidateStore() whenever products, rates, or reviews change.
export const revalidate = 120;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "";

async function describe(p: ProductDetail, locale: string) {
  const t = await getTranslations({ locale, namespace: "Product" });
  const tStone = await getTranslations({ locale, namespace: "Stone" });
  const colour = t(`colours.${p.metalColour}`);
  const metal = t(`metals.${p.metal}`);
  const lower = (s: string) => (locale === "en" ? s.toLowerCase() : s);
  const material = p.metal === "GOLD" ? `${PURITY_LABEL[p.purity]} ${lower(colour)} ${lower(metal)}` : PURITY_LABEL[p.purity];
  const stoneNames = [...new Set(p.stones.map((s) => tStone(s.type)))];
  const parts = [t("crafted", { material })];
  if (stoneNames.length) parts.push(t("setWith", { stones: new Intl.ListFormat(locale, { type: "conjunction" }).format(stoneNames) }));
  parts.push(t("netWeightLine", { weight: p.netWeight.toFixed(2) }));
  return parts.join(" ");
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProduct(slug, locale);
  if (!p) return {};
  const description = p.seoDesc ?? p.description ?? (await describe(p, locale));
  return pageMeta({ locale, path: `/product/${slug}`, title: p.seoTitle ?? p.name, description, image: p.images[0]?.url });
}

export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = await getProduct(slug, locale);
  if (!p) notFound();

  const [t, tc, tHome, tStone, related, about, store, rates, reviews] = await Promise.all([
    getTranslations("Product"),
    getTranslations("Common"),
    getTranslations("Home"),
    getTranslations("Stone"),
    getRelated(p, locale),
    describe(p, locale),
    getStoreSettings(),
    getRates(),
    db.review.findMany({
      where: { productId: p.id, isApproved: true },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, name: true, rating: true, title: true, body: true, createdAt: true },
    }),
  ]);

  const url = `${SITE_URL}/${locale === "en" ? "" : `${locale}/`}product/${p.slug}`;
  // Without a WhatsApp number set in Admin → Settings, wa.me opens a "choose contact" screen.
  const whatsapp = `https://wa.me/${store.whatsapp}?text=${encodeURIComponent(t("enquireMsg", { name: p.name, sku: p.sku, url }))}`;
  const price = p.breakup?.total ?? null;
  const canBuy = price !== null && p.stock > 0;
  const stockLabel = p.stock > 3 ? t("inStock") : p.stock > 0 ? t("lowStock", { count: p.stock }) : t("madeToOrder");

  const stoneSummary = p.stones
    .map((s) => {
      const label = s.name ? `${tStone(s.type)} (${s.name})` : tStone(s.type);
      const parts = [label, `${s.count} pcs`];
      if (s.carat != null && s.carat > 0) parts.push(`${s.carat} ct`);
      return parts.join(" · ");
    })
    .join(", ");

  const specs: [string, string][] = [
    [t("sku"), p.sku],
    [t("metal"), `${t(`metals.${p.metal}`)}${p.metal === "GOLD" ? ` · ${t(`colours.${p.metalColour}`)}` : ""}`],
    [t("purity"), PURITY_LABEL[p.purity]],
    [t("gross"), `${p.grossWeight.toFixed(3)} g`],
    [t("net"), `${p.netWeight.toFixed(3)} g`],
    ...(stoneSummary ? ([[t("stones"), stoneSummary]] as [string, string][]) : []),
    ...(p.huid ? ([[t("huid"), p.huid]] as [string, string][]) : []),
    ...(p.dimensions ? ([[t("dimensions"), p.dimensions]] as [string, string][]) : []),
    [t("category"), p.category.name],
  ];

  const promises = [
    { icon: BadgeCheck, label: tHome("promise.p1t") },
    { icon: Truck, label: tHome("promise.p4t") },
    { icon: Repeat, label: tHome("promise.p3t") },
    { icon: ShieldCheck, label: tHome("promise.p2t") },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: about,
    image: p.images.map((i) => (i.url.startsWith("http") ? i.url : `${SITE_URL}${i.url}`)),
    brand: { "@type": "Brand", name: "Keshora Luxe" },
    material: PURITY_LABEL[p.purity],
    ...(price !== null && {
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price,
        availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
        url,
      },
    }),
  };

  return (
    <IntlScope namespaces={["Delivery"]}>
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="bg-jaali-dark border-b border-gold/45 bg-maroon text-ivory">
        <div className="container-royal flex flex-wrap items-center justify-between gap-2 py-3.5">
          <Breadcrumbs
            light
            items={[
              { label: p.category.name, href: `/category/${p.category.slug}` },
              { label: p.name },
            ]}
          />
          <p className="hidden items-center gap-1.5 font-heading text-[10px] tracking-[0.18em] text-gold-200/90 uppercase sm:inline-flex">
            <Crown className="size-3.5 text-gold-300" aria-hidden />
            {t("royalVaultTag")}
          </p>
        </div>
        <div aria-hidden className="bg-temple h-2.5 bg-maroon-950/90 opacity-85" />
      </div>

      <div className="container-royal pt-5 pb-14 sm:pt-7">
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link
            href={`/category/${p.category.slug}`}
            className="inline-flex items-center gap-1.5 font-heading text-xs tracking-[0.14em] text-maroon uppercase transition hover:text-kumkum"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to {p.category.name}
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-start lg:gap-12">
          <ProductGallery
            images={p.images}
            videos={p.videos}
            spinFrames={p.spinFrames}
            model3dUrl={p.model3dUrl}
            metalColour={p.metalColour}
            name={p.name}
            zoomHint={t("zoomHint")}
            imageLabel={p.images.map((_, i) => t("image", { n: i + 1 }))}
            videoLabel={t("video")}
            spinLabel={t("view360")}
            spinHint={t("drag360")}
            zoomLabel={t("zoomImage")}
            closeLabel={t("closeModal")}
          />

          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-heading text-xs tracking-[0.2em] text-gold-text uppercase">
                  <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
                  {p.collections[0]?.name ?? p.category.name}
                </p>
                <h1 className="mt-1.5 font-display text-3xl leading-tight font-semibold text-maroon sm:text-4xl lg:text-[2.45rem]">{p.name}</h1>
              </div>
              <div className="shrink-0 pt-1">
                <DropHintButton name={p.name} sku={p.sku} label="Share" copiedLabel={t("hintCopied")} />
              </div>
            </div>
            <p className="mt-1.5 text-xs font-medium tracking-wide text-ink-soft sm:text-[13px]">
              {[
                PURITY_LABEL[p.purity],
                p.metal === "GOLD" ? t(`colours.${p.metalColour}`) : t(`metals.${p.metal}`),
                `${p.netWeight.toFixed(2)} g Net Wt`,
                stoneSummary || null,
              ]
                .filter(Boolean)
                .join("  |  ")}
            </p>
            {p.tagline && <p className="mt-1.5 font-display text-base text-ink-soft italic sm:text-lg">{p.tagline}</p>}

            <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
              <span className="border border-gold/40 bg-ivory-dark/70 px-2.5 py-1 font-heading tracking-wider text-maroon uppercase">
                {t("sku")}: {p.sku}
              </span>
              {p.metal === "GOLD" && (
                <span className="inline-flex items-center gap-1 border border-emerald/30 bg-emerald/5 px-2.5 py-1 text-emerald">
                  <BadgeCheck className="size-3.5" /> {tc("hallmarked")}
                </span>
              )}
              {p.isNew && (
                <span className="border border-gold-300/60 bg-emerald px-2.5 py-1 font-heading text-[10px] tracking-[0.16em] text-gold-100 uppercase">
                  {tc("new")}
                </span>
              )}
              {p.isBestseller && (
                <span className="border border-gold-300/60 bg-kumkum px-2.5 py-1 font-heading text-[10px] tracking-[0.16em] text-gold-100 uppercase">
                  {tc("bestseller")}
                </span>
              )}
            </div>

            <OrnamentDivider className="my-4 justify-start" />

            {price !== null ? (
              <div className="bg-jaali-dark relative flex items-center justify-between gap-4 border border-gold/70 bg-maroon px-6 py-5 text-ivory shadow-[var(--shadow-float)]">
                <span aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/30" />
                <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
                <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />
                <div className="relative">
                  <p className="text-gold-metal font-heading text-3xl font-semibold tabular-nums sm:text-4xl">{formatINR(price)}</p>
                  <p className="mt-1 text-xs text-ivory/80">{t("inclTaxes")}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <p className="inline-block border border-gold/40 bg-maroon-950/55 px-2.5 py-0.5 text-[11px] font-medium text-gold-200 tabular-nums">
                      {t("emiFrom", { emi: formatINR(estimateEmi(price)) })}
                    </p>
                    <EmiPlansModal price={price} />
                  </div>
                </div>
                {p.metal === "GOLD" && (
                  // royal BIS wax-seal crest
                  <span className="relative grid size-16 shrink-0 place-items-center rounded-full bg-kumkum text-center text-gold-100 shadow-[0_4px_12px_rgba(20,2,5,.55)] ring-2 ring-gold/80 ring-offset-2 ring-offset-maroon sm:size-[4.5rem]">
                    <span className="flex flex-col items-center leading-none">
                      <BadgeCheck className="size-4 text-gold-200" strokeWidth={1.6} />
                      <span className="mt-1 font-heading text-[9px] tracking-[0.14em] uppercase">BIS</span>
                    </span>
                  </span>
                )}
              </div>
            ) : (
              <div className="bg-jaali-dark relative border border-gold/65 bg-maroon p-6 text-ivory shadow-[var(--shadow-float)]">
                <span aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
                <p className="text-gold-metal relative font-display text-2xl font-semibold italic">{t("onRequestTitle")}</p>
                <p className="relative mt-1 text-sm text-ivory/85">{t("onRequestText")}</p>
              </div>
            )}

            {/* At-a-glance royal specification plaque */}
            <dl className="mt-4 grid grid-cols-3 divide-x divide-gold/30 border border-gold/50 bg-ivory-dark/80 text-center">
              <div className="px-2 py-2.5 sm:px-3">
                <dt className="font-heading text-[10px] tracking-[0.14em] text-gold-text uppercase">{t("purity")}</dt>
                <dd className="mt-0.5 text-xs font-semibold text-maroon sm:text-sm">{PURITY_LABEL[p.purity]}</dd>
              </div>
              <div className="px-2 py-2.5 sm:px-3">
                <dt className="font-heading text-[10px] tracking-[0.14em] text-gold-text uppercase">{t("net")}</dt>
                <dd className="mt-0.5 text-xs font-semibold text-maroon tabular-nums sm:text-sm">{p.netWeight.toFixed(2)} g</dd>
              </div>
              <div className="px-2 py-2.5 sm:px-3">
                <dt className="font-heading text-[10px] tracking-[0.14em] text-gold-text uppercase">{p.huid ? t("huid") : t("category")}</dt>
                <dd className="mt-0.5 truncate text-xs font-semibold text-maroon sm:text-sm">{p.huid ?? p.category.name}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <p className="flex items-center gap-2 text-emerald">
                <span className="size-2 rounded-full bg-emerald" /> {stockLabel}
              </p>
              <p className="flex items-center gap-1.5 text-xs font-medium text-maroon/90">
                <Clock className="size-3.5 text-gold-text" aria-hidden />
                {p.stock > 0 ? t("dispatchFast") : t("dispatchCrafted", { days: p.dispatchDays ?? 14 })}
              </p>
            </div>

            {/* actions */}
            {canBuy ? (
              <PdpPurchaseActions
                productId={p.id}
                slug={p.slug}
                sku={p.sku}
                metal={p.metal}
                purity={p.purity}
                metalColour={p.metalColour}
                rates={rates}
                baseBreakup={p.breakup}
                categorySlug={p.category.slug}
                maxStock={p.stock}
                formattedPrice={formatINR(price)}
                variants={p.variants}
                labels={{
                  qty: t("quantity"),
                  selectSize: t("selectSize"),
                  findSize: t("findSize"),
                  engravingLabel: t("engravingLabel"),
                  engravingPlaceholder: t("engravingPlaceholder"),
                }}
              />
            ) : (
              <div className="mt-6 grid grid-cols-[1fr_auto] gap-3">
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tracking-[0.14em] inline-flex min-h-12 items-center justify-center gap-2 bg-[#157a40] px-8 font-heading text-[13px] text-white uppercase transition hover:bg-[#116434]"
                >
                  {t("enquire")}
                </a>
                <WishlistButton slug={p.slug} className={buttonClass("outline", "lg", "min-w-12 px-4 text-xl")} />
              </div>
            )}
            {price !== null && !canBuy && <p className="mt-3 text-sm text-ink-soft">{tc("madeToOrder")}</p>}
            {canBuy && <DeliveryCheck />}

            <div className="mt-5 flex flex-wrap gap-3">
              {canBuy && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-2 border border-emerald/45 bg-emerald/5 px-4 font-heading text-[11px] tracking-[0.14em] text-emerald uppercase transition hover:bg-emerald/10"
                >
                  {t("enquire")}
                </a>
              )}
              <LinkButton href={`/appointment?product=${p.sku}`} variant="outline" size="sm" className="min-h-10 border-gold/65">
                <CalendarHeart className="size-4" /> {t("bookTrial")}
              </LinkButton>
              <DropHintButton name={p.name} sku={p.sku} label={t("dropHint")} copiedLabel={t("hintCopied")} />
            </div>

            {/* Royal palace promise seals */}
            <ul className="mt-7 grid grid-cols-2 gap-px border border-gold/55 bg-gold/30 text-xs text-maroon sm:grid-cols-4">
              {promises.map(({ icon: Icon, label }) => (
                <li key={label} className="bg-jaali flex flex-col items-center gap-2 bg-ivory-dark/90 p-3.5 text-center">
                  <Icon className="size-5 text-gold-text" strokeWidth={1.45} aria-hidden />
                  <span className="leading-snug">{label}</span>
                </li>
              ))}
            </ul>

            {/* Royal treasury scroll sections */}
            <div className="mt-7 space-y-3">
              <Section title={t("aboutPiece")} open>
                {p.description && <p className="mb-3 leading-relaxed text-ink-soft">{p.description}</p>}
                <p className="leading-relaxed text-ink-soft">{about}</p>
              </Section>

              {p.breakup && (
                <Section title={t("priceBreakup")} open>
                  <div className="relative bg-ivory/90 px-4 py-2 sm:px-5">
                    <span aria-hidden className="pointer-events-none absolute inset-0 border border-gold/45" />
                    <span aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/15" />
                    <PriceBreakupTable breakup={p.breakup} className="relative" />
                  </div>
                </Section>
              )}

              <Section title={t("specs")} open>
                {/* royal ledger */}
                <dl className="grid grid-cols-[auto_1fr] border border-gold/50 bg-ivory/80 text-sm">
                  {specs.map(([k, v], i) => (
                    <div key={k} className={cn("contents", i % 2 === 0 && "[&>*]:bg-sandal/40")}>
                      <dt className="border-b border-gold/25 px-4 py-2.5 font-heading text-xs tracking-[0.12em] text-gold-text uppercase">{k}</dt>
                      <dd className="border-b border-gold/25 px-4 py-2.5 font-medium text-maroon">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Section>

              {p.karigarNote && (
                <Section title={t("karigarNote")} open>
                  <div className="relative border border-gold/45 bg-sandal/35 p-4">
                    <p className="mb-1.5 font-heading text-[10px] tracking-[0.16em] text-gold-text uppercase">
                      {t("karigarCraftLabel")}
                    </p>
                    <blockquote className="border-l-2 border-gold pl-4 font-display text-lg text-maroon italic">
                      {p.karigarNote}
                    </blockquote>
                  </div>
                </Section>
              )}

              <div className="pt-2">
                <PackagingShowcase title={t("unboxingTitle")} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <MandalaBand className="pb-12" />

      {related.length > 0 && (
        <section className="defer-render bg-jaali border-t border-gold/45 bg-sandal/40 py-16 sm:py-20">
          <div className="container-royal">
            <SectionHeading eyebrow={t("relatedEyebrow")} title={t("completeLook")} />
            <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((r) => (
                <li key={r.slug}>
                  <ProductCard product={r} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <ProductReviews
        slug={p.slug}
        initialReviews={reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))}
        labels={{
          title: t("reviewsTitle"),
          countText: t("reviewsCount", { count: reviews.length }),
          empty: t("noReviews"),
          write: t("writeReview"),
          name: t("reviewName"),
          rating: t("reviewRating"),
          headline: t("reviewTitle"),
          body: t("reviewBody"),
          submit: t("submitReview"),
          pending: t("reviewPending"),
          error: t("reviewError"),
        }}
      />
    </>
    </IntlScope>
  );
}

function Section({ title, open = false, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details className="group border border-gold/55 bg-ivory-dark/70 px-5 py-1 shadow-[var(--shadow-card)]" open={open}>
      <summary className="tracking-royal flex min-h-11 cursor-pointer list-none items-center justify-between py-3.5 font-heading text-xs font-semibold text-maroon uppercase focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2.5">
          <Lotus className="h-3.5 text-gold" /> {title}
        </span>
        <span className="text-lg leading-none text-gold-text transition group-open:rotate-45">+</span>
      </summary>
      <div className="border-t border-gold/25 pt-4 pb-5">{children}</div>
    </details>
  );
}
