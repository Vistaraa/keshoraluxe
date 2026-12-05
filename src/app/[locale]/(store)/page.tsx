import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CalendarHeart, Gift, Heart, PartyPopper, Quote, Repeat, Scale, Sparkles, Star, Truck, BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame, DarbarFrame, Lotus, MandalaBand, OrnamentDivider, SectionHeading } from "@/components/royal";
import { AnimatedStat, RoyalAmbientMotes, RoyalTiltCard, ScrollScrubMandala } from "@/components/motion/RoyalMotion";
import { buttonClass, LinkButton } from "@/components/ui/Button";
import { Faq } from "@/components/store/Faq";
import { HeroSlider } from "@/components/store/HeroSlider";
import { NewsletterForm } from "@/components/store/NewsletterForm";
import { PriceBreakupTable } from "@/components/store/PriceBreakupTable";
import { ProductCard, type ProductCardData } from "@/components/store/ProductCard";
import { Reveal } from "@/components/store/Reveal";
import {
  getBanners,
  getCategories,
  getCollections,
  getProductsBy,
  getShowcaseProduct,
  getTestimonials,
} from "@/lib/catalog";
import { PRICE_BUCKETS } from "@/lib/filters";
import { getFaqs } from "@/lib/content";
import { getStoreSettings } from "@/lib/settings";
import { jsonLd, pageMeta, SITE_URL } from "@/lib/seo";
import { HERO_FALLBACK } from "@/lib/sample-data";
import { getSiteMedia } from "@/lib/site-media";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { BgVideo } from "@/components/store/BgVideo";

// Cached via ISR + storeCache; Admin mutations and orders call revalidateStore().
export const revalidate = 120;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return pageMeta({ locale, path: "/", title: t("title"), description: t("description") });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tc, tNav, categories, collections, newArrivals, bestsellers, showcase, testimonials, banners, homeFaqs, store, media] = await Promise.all([
    getTranslations("Home"),
    getTranslations("Common"),
    getTranslations("Nav"),
    getCategories(locale),
    getCollections(locale),
    getProductsBy("new", locale),
    getProductsBy("bestseller", locale),
    getShowcaseProduct(locale),
    getTestimonials(locale),
    getBanners(locale),
    getFaqs(locale, true),
    getStoreSettings(),
    getSiteMedia(),
  ]);

  // Google: who we are (only facts the owner has entered in Settings).
  const org = {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    name: store.legalName || "Keshora Luxe",
    url: SITE_URL,
    logo: `${SITE_URL}/brand/logo-full.png`,
    image: `${SITE_URL}/brand/logo-full.png`,
    ...(store.phone && { telephone: store.phone }),
    ...(store.email && { email: store.email }),
    ...(store.address && { address: { "@type": "PostalAddress", streetAddress: store.address, addressRegion: store.state || undefined, addressCountry: "IN" } }),
    ...(store.mapUrl && { hasMap: store.mapUrl }),
    sameAs: [store.instagram, store.facebook, store.youtube].filter(Boolean),
  };

  // Slides come from Admin → Hero banners; the built-in ones are only a fallback.
  const slides = banners.length
    ? banners.map((b) => ({ ...b, cta: b.cta || tc("shopNow") }))
    : [
        ...HERO_FALLBACK,
      ].map((s) => ({
        eyebrow: t(`hero.${s.key}.eyebrow`),
        title: t(`hero.${s.key}.title`),
        subtitle: t(`hero.${s.key}.subtitle`),
        cta: t(`hero.${s.key}.cta`),
        href: s.href,
        image: s.image,
        imageMob: s.imageMob,
        video: s.video,
      }));

  const occasions = [
    { key: "wedding", icon: Heart },
    { key: "engagement", icon: Sparkles },
    { key: "festive", icon: PartyPopper },
    { key: "daily", icon: CalendarHeart },
    { key: "gifting", icon: Gift },
  ] as const;

  const promises = [
    { icon: BadgeCheck, t: "p1t", d: "p1d" },
    { icon: Scale, t: "p2t", d: "p2d" },
    { icon: Repeat, t: "p3t", d: "p3d" },
    { icon: Truck, t: "p4t", d: "p4d" },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(org)} />
      <HeroSlider
        slides={slides}
        primary={{ label: t("hero.s3.cta"), href: "/gold-rate" }}
        secondary={{ label: t("hero.secondary"), href: "/appointment" }}
        pauseLabel={tc("pauseMotion")}
        playLabel={tc("playMotion")}
      />

      {/* ── Key facts band (Squarespace-style stats) ─────── */}
      <section className="border-b border-line bg-ivory-dark">
        <dl className="container-royal grid grid-cols-2 divide-line py-10 lg:grid-cols-4 lg:divide-x">
          {(["f1", "f2", "f3", "f4"] as const).map((k, i) => (
            <Reveal key={k} delay={i * 80} className="px-4 py-4 text-center lg:py-2">
              <dt className="sr-only">{t(`facts.${k}l`)}</dt>
              <dd>
                <AnimatedStat value={t(`facts.${k}v`)} className="text-gold-metal block font-heading text-4xl font-semibold sm:text-5xl" />
                <span className="mx-auto mt-2 block max-w-[14rem] text-sm leading-snug text-ink-soft">
                  {t(`facts.${k}l`)}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* ── Shop by category ─────────────────────────────── */}
      <section className="defer-render container-royal py-16 sm:py-24">
        <DarbarFrame className="max-sm:px-3">
          <Reveal>
            <SectionHeading eyebrow={t("categories.eyebrow")} title={t("categories.title")} subtitle={t("categories.subtitle")} />
          </Reveal>
          <ul className="scrollbar-none -mx-3 mt-12 flex snap-x gap-5 overflow-x-auto px-3 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:gap-8 sm:overflow-visible sm:px-0 lg:grid-cols-8 lg:gap-5">
            {categories.map((c, i) => (
              <li key={c.slug} className="w-[30%] shrink-0 snap-start sm:w-auto">
                <Reveal delay={i * 60}>
                  <Link href={`/category/${c.slug}`} className="group block text-center">
                    <ArchFrame className="aspect-[3/4] w-full transition duration-500 group-hover:-translate-y-1.5">
                      {c.image && (
                        <Image
                          src={sizedImageSrc(c.image, 640)}
                          alt=""
                          fill sizes="(min-width: 1024px) 12vw, (min-width: 640px) 25vw, 30vw"
                          unoptimized={isDirectImageSrc(c.image)}
                          className="object-cover transition duration-700 group-hover:scale-110"
                        />
                      )}
                    </ArchFrame>
                    <span className="mt-3 block font-display text-[15px] leading-tight font-semibold text-maroon group-hover:text-kumkum sm:text-base">
                      {c.name}
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </DarbarFrame>
      </section>

      {/* ── Signature collections ────────────────────────── */}
      <section className="defer-render bg-jaali bg-sandal/50 py-20 sm:py-28">
        <div className="container-royal">
          <Reveal>
            <SectionHeading eyebrow={t("collections.eyebrow")} title={t("collections.title")} />
          </Reveal>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {collections.slice(0, 4).map((c, i) => (
              <Reveal key={c.slug} delay={i * 80}>
                <RoyalTiltCard tilt={4.5}>
                  <Link href={`/collections/${c.slug}`} className="group block">
                    <ArchFrame className="aspect-[3/4.4] w-full">
                      {c.image && (
                        <Image
                          src={sizedImageSrc(c.image, 640)}
                          alt=""
                          fill sizes="(min-width: 1024px) 25vw, 50vw"
                          unoptimized={isDirectImageSrc(c.image)}
                          className="object-cover transition duration-700 group-hover:scale-105"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-maroon-950/95 via-maroon-950/30 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4 text-center sm:p-6">
                        <h3 className="tracking-royal font-heading text-sm font-semibold text-gold-200 uppercase sm:text-lg">
                          {c.name}
                        </h3>
                        <p className="mt-1 hidden font-display text-base text-ivory/80 italic sm:block">{c.description}</p>
                        <span className="mt-3 inline-flex items-center gap-2 text-xs tracking-[0.2em] text-gold-300 uppercase">
                          {tc("explore")}{" "}
                          <ArrowRight className="size-3.5 transition-transform duration-300 ease-[var(--ease-royal)] group-hover:translate-x-1.5" />
                        </span>
                      </div>
                    </ArchFrame>
                  </Link>
                </RoyalTiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <ProductRow
        eyebrow={t("newArrivals.eyebrow")}
        title={t("newArrivals.title")}
        products={newArrivals}
        viewAll={{ label: tc("viewAll"), href: "/shop?sort=new" }}
      />

      {/* ── Bridal story + journey ───────────────────────── */}
      <section className="defer-render bg-jaali-dark relative overflow-hidden bg-maroon text-ivory">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_25%_30%,rgba(155,35,53,.6),transparent_55%)]" />
        <div className="container-royal relative grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-2">
          <Reveal className="relative mx-auto w-full max-w-sm">
            <ScrollScrubMandala className="absolute -inset-[18%] text-gold/20" />
            <ArchFrame className="aspect-[4/5] w-full" tone="light">
              {media.homeBridalImage && <Image src={media.homeBridalImage} alt="" fill sizes="384px" className="object-cover" />}
              {media.homeBridalVideo && <BgVideo src={media.homeBridalVideo} />}
            </ArchFrame>
          </Reveal>
          <Reveal delay={120} className="text-center lg:text-left">
            <p className="font-display text-xl text-gold-200 italic">{t("bridal.eyebrow")}</p>
            <h2 className="text-gold-metal tracking-royal mt-2 font-heading text-3xl font-semibold uppercase sm:text-5xl">
              {t("bridal.title")}
            </h2>
            <OrnamentDivider tone="light" className="mt-5 lg:justify-start" />
            <p className="mx-auto mt-6 max-w-xl leading-relaxed text-ivory/90 lg:mx-0">{t("bridal.text")}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start">
              <LinkButton href="/appointment?type=bridal" size="lg">
                {t("bridal.cta")} <ArrowRight className="size-4" />
              </LinkButton>
              <LinkButton href="/custom-jewellery" variant="outline-light" size="lg">
                {tNav("customKarigari")} <ArrowRight className="size-4" />
              </LinkButton>
            </div>
          </Reveal>
        </div>

        {/* numbered journey */}
        <div className="container-royal relative pb-20 sm:pb-28">
          <Reveal>
            <p className="text-center font-display text-xl text-gold-200 italic">{t("journey.eyebrow")}</p>
            <h2 className="text-gold-metal tracking-royal mt-1 text-center font-heading text-2xl font-semibold uppercase sm:text-4xl">
              {t("journey.title")}
            </h2>
          </Reveal>
          <ol className="mt-12 grid gap-px overflow-hidden border border-gold/25 bg-gold/25 sm:grid-cols-2 lg:grid-cols-4">
            {(["s1", "s2", "s3", "s4"] as const).map((k, i) => (
              <li key={k} className="bg-maroon">
                <Reveal delay={i * 100} className="flex h-full flex-col p-7">
                  <span className="text-gold-metal font-heading text-5xl font-semibold">0{i + 1}</span>
                  <h3 className="tracking-royal mt-5 font-heading text-sm font-semibold text-gold-200 uppercase">
                    {t(`journey.${k}t`)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ivory/85">{t(`journey.${k}d`)}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
        <div className="bg-temple h-3 bg-maroon-950" />
      </section>

      <ProductRow
        eyebrow={t("trending.eyebrow")}
        title={t("trending.title")}
        products={bestsellers}
        viewAll={{ label: tc("viewAll"), href: "/shop" }}
      />

      {/* ── Transparent pricing (editorial split) ────────── */}
      {showcase?.breakup && (
        <section className="defer-render border-y border-line bg-ivory-dark">
          <div className="container-royal grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-2 lg:gap-20">
            <Reveal>
              <p className="font-display text-xl text-kumkum italic">{t("pricing.eyebrow")}</p>
              <h2 className="tracking-royal mt-2 font-heading text-3xl leading-tight font-semibold text-maroon uppercase sm:text-5xl">
                {t("pricing.title")}
              </h2>
              <OrnamentDivider className="mt-5 justify-start" />
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">{t("pricing.text")}</p>
              <LinkButton href="/gold-rate" variant="maroon" size="lg" className="mt-8">
                {t("pricing.cta")} <ArrowRight className="size-4" />
              </LinkButton>
            </Reveal>
            <Reveal delay={120}>
              <div className="relative border border-gold/50 bg-ivory p-6 shadow-[0_30px_60px_-30px_rgba(61,8,18,.35)] sm:p-8">
                <span className="absolute -top-3 left-6 bg-kumkum px-3 py-1 font-heading text-xs tracking-[0.2em] text-gold-100 uppercase">
                  {t("pricing.sample")}
                </span>
                <div className="flex items-center gap-4">
                  {showcase.images[0] && (
                    <ArchFrame className="aspect-[4/5] w-16 shrink-0" outline={false}>
                      <Image
                        src={sizedImageSrc(showcase.images[0].url, 240)}
                        alt=""
                        fill sizes="64px"
                        unoptimized={isDirectImageSrc(showcase.images[0].url)}
                        className="object-cover"
                      />
                    </ArchFrame>
                  )}
                  <Link href={`/product/${showcase.slug}`} className="font-display text-2xl font-semibold text-maroon hover:text-kumkum">
                    {showcase.name}
                  </Link>
                </div>
                <PriceBreakupTable breakup={showcase.breakup} className="mt-5" />
              </div>
            </Reveal>
          </div>
        </section>
      )}

      <MandalaBand className="pt-16 sm:pt-20" />

      {/* ── Occasion & budget ────────────────────────────── */}
      <section className="defer-render container-royal py-20 sm:py-28">
        <DarbarFrame className="bg-jaali bg-ivory-dark/75 shadow-[var(--shadow-card)] max-sm:px-3">
          <Reveal>
            <SectionHeading eyebrow={t("occasion.eyebrow")} title={t("occasion.title")} />
          </Reveal>

          {/* Top Tier: 5 Animated Royal Celebration Medallion Tiles */}
          <div className="mt-12 grid grid-cols-2 gap-3.5 sm:grid-cols-5 sm:gap-5">
            {occasions.map(({ key, icon: Icon }, i) => (
              <Reveal key={key} delay={i * 65} className={i === 4 ? "col-span-2 sm:col-span-1" : ""}>
                <RoyalTiltCard tilt={4}>
                  <Link
                    href={`/shop?occasion=${key}`}
                    className="group relative flex h-full flex-col items-center justify-center gap-3.5 border border-gold/55 bg-ivory/95 px-4 py-7 text-center shadow-[var(--shadow-card)] transition-all duration-300 ease-[var(--ease-royal)] hover:-translate-y-1 hover:border-gold hover:bg-sandal/60 hover:shadow-[var(--shadow-float)]"
                  >
                    {/* Engraved inner palace border & animated corner brackets */}
                    <span aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25 transition-colors duration-300 group-hover:border-gold/55" />
                    <span aria-hidden className="pointer-events-none absolute top-1.5 left-1.5 size-2 border-t border-l border-gold/60 transition-all duration-300 group-hover:size-3 group-hover:border-kumkum" />
                    <span aria-hidden className="pointer-events-none absolute top-1.5 right-1.5 size-2 border-t border-r border-gold/60 transition-all duration-300 group-hover:size-3 group-hover:border-kumkum" />
                    <span aria-hidden className="pointer-events-none absolute right-1.5 bottom-1.5 size-2 border-r border-b border-gold/60 transition-all duration-300 group-hover:size-3 group-hover:border-kumkum" />
                    <span aria-hidden className="pointer-events-none absolute bottom-1.5 left-1.5 size-2 border-b border-l border-gold/60 transition-all duration-300 group-hover:size-3 group-hover:border-kumkum" />

                    {/* Orbital gold medallion */}
                    <span className="relative grid size-14 place-items-center rounded-full border border-gold/65 bg-ivory-dark text-kumkum ring-4 ring-gold/10 transition-all duration-300 group-hover:scale-105 group-hover:border-gold group-hover:bg-maroon group-hover:text-gold-200 group-hover:ring-gold/30 group-hover:shadow-[var(--shadow-gold-glow)]">
                      <span
                        aria-hidden
                        className="motion-safe:group-hover:animate-spin-slow pointer-events-none -inset-1.5 absolute rounded-full border border-dashed border-gold/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />
                      <Icon className="relative size-6 transition-transform duration-300 group-hover:scale-110" strokeWidth={1.35} />
                    </span>

                    <span className="relative inline-flex items-center gap-1.5 font-heading text-xs font-semibold tracking-[0.16em] text-maroon uppercase transition-colors group-hover:text-kumkum">
                      {tNav(`occasion.${key}`)}
                      <ArrowRight className="size-3 -translate-x-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                    </span>
                  </Link>
                </RoyalTiltCard>
              </Reveal>
            ))}
          </div>

          {/* Ornamental Lotus Bridge separating Celebrations from Budget Plaques */}
          <div aria-hidden className="my-7 flex items-center justify-center gap-3 px-6">
            <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-transparent to-gold/65" />
            <span className="size-1 rotate-45 bg-gold-600/80" />
            <Lotus className="h-3.5 text-gold-600/85" />
            <span className="size-1 rotate-45 bg-gold-600/80" />
            <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-transparent to-gold/65" />
          </div>

          {/* Bottom Tier: 4 Maharaja Sovereign Gold Price Plaques */}
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {PRICE_BUCKETS.map((b, i) => (
              <Reveal key={b.key} delay={120 + i * 65}>
                <RoyalTiltCard tilt={3.5}>
                  <Link
                    href={`/shop?${new URLSearchParams({ ...(b.min ? { min: String(b.min) } : {}), ...(b.max ? { max: String(b.max) } : {}) })}`}
                    className={buttonClass(
                      "gold",
                      "lg",
                      "group h-full min-h-[4.5rem] w-full justify-between px-3.5 py-4 text-left text-xs whitespace-normal shadow-[var(--shadow-float)] sm:px-5 sm:text-[13px]",
                    )}
                  >
                    <span className="flex items-center gap-2 font-semibold tabular-nums">
                      <span aria-hidden className="hidden size-1.5 shrink-0 rotate-45 bg-maroon-900/75 transition-transform duration-300 group-hover:rotate-[135deg] sm:inline-block" />
                      <span>{tNav(`price.${b.key}`)}</span>
                    </span>
                    <ArrowRight className="size-3.5 shrink-0 opacity-75 transition-transform duration-300 ease-[var(--ease-royal)] group-hover:translate-x-1 group-hover:opacity-100" aria-hidden />
                  </Link>
                </RoyalTiltCard>
              </Reveal>
            ))}
          </div>
        </DarbarFrame>
      </section>

      {/* ── Promise ──────────────────────────────────────── */}
      <section className="defer-render border-y border-line bg-sandal/60">
        <div className="container-royal py-16">
          <SectionHeading eyebrow={t("promise.eyebrow")} title={t("promise.title")} />
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {promises.map(({ icon: Icon, t: tk, d }, i) => (
              <li key={tk} className="group text-center">
                <Reveal delay={i * 70}>
                  <span className="relative mx-auto grid size-16 place-items-center rounded-full border border-gold/60 ring-4 ring-gold/15 ring-offset-2 ring-offset-sandal transition-all duration-300 group-hover:border-gold group-hover:bg-maroon group-hover:ring-gold/30 group-hover:shadow-[var(--shadow-gold-glow)]">
                    <span aria-hidden className="motion-safe:group-hover:animate-spin-slow pointer-events-none -inset-1.5 absolute rounded-full border border-dashed border-gold/45 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <Icon className="relative size-6 text-kumkum transition-colors duration-300 group-hover:text-gold-200" strokeWidth={1.4} />
                  </span>
                  <h3 className="mt-4 font-heading text-sm font-semibold tracking-[0.12em] text-maroon uppercase">
                    {t(`promise.${tk}`)}
                  </h3>
                  <p className="mx-auto mt-2 max-w-[15rem] text-sm text-ink-soft">{t(`promise.${d}`)}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <MandalaBand className="pt-16 sm:pt-20" />

      {/* ── Testimonials ─────────────────────────────────── */}
      {testimonials.length > 0 && (
        <section className="defer-render container-royal py-20 sm:py-28">
          <Reveal>
            <SectionHeading eyebrow={t("testimonials.eyebrow")} title={t("testimonials.title")} />
          </Reveal>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {testimonials.map((r, i) => (
              <Reveal key={r.name} delay={i * 100}>
                <figure className="relative h-full bg-ivory-dark px-8 pt-12 pb-10 text-center shadow-[0_10px_30px_-18px_rgba(61,8,18,.45)]">
                  {/* scroll rods + double gold border */}
                  <span aria-hidden className="absolute inset-x-[-6px] top-0 h-2.5 rounded-full bg-gold-metal shadow" />
                  <span aria-hidden className="absolute inset-x-[-6px] bottom-0 h-2.5 rounded-full bg-gold-metal shadow" />
                  <span aria-hidden className="pointer-events-none absolute inset-x-3 inset-y-5 border border-gold/45" />
                  <span aria-hidden className="pointer-events-none absolute inset-x-5 inset-y-7 border border-gold/20" />
                  <span className="absolute top-4 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border border-gold bg-maroon text-gold-200">
                    <Quote className="size-4" />
                  </span>
                  <div className="mt-6 flex justify-center gap-1 text-gold" role="img" aria-label={`${r.rating} / 5`}>
                    {Array.from({ length: r.rating }).map((_, s) => (
                      <Star key={s} className="size-4 fill-current" />
                    ))}
                  </div>
                  <blockquote className="mt-4 font-display text-lg leading-relaxed text-ink italic">“{r.quote}”</blockquote>
                  <figcaption className="mt-5 font-heading text-xs tracking-[0.16em] text-maroon uppercase">
                    {r.name} {r.city && <span className="text-gold-text">· {r.city}</span>}
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ── FAQ ──────────────────────────────────────────── */}
      <section className="defer-render border-t border-line bg-ivory-dark">
        <div className="container-royal grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_2fr] lg:gap-20">
          <Reveal>
            <p className="font-display text-xl text-kumkum italic">{t("faq.eyebrow")}</p>
            <h2 className="tracking-royal mt-2 font-heading text-3xl font-semibold text-maroon uppercase sm:text-4xl">
              {t("faq.title")}
            </h2>
            <OrnamentDivider className="mt-5 justify-start" />
          </Reveal>
          <Faq
            locale={locale}
            items={homeFaqs.length ? homeFaqs.map((f) => ({ q: f.q, a: f.a })) : (["1", "2", "3", "4", "5"] as const).map((n) => ({ q: t(`faq.q${n}`), a: t(`faq.a${n}`) }))}
          />
        </div>
      </section>

      {/* ── Final call to action ─────────────────────────── */}
      <section className="defer-render bg-jaali-dark relative overflow-hidden bg-kumkum text-ivory">
        <RoyalAmbientMotes />
        <ScrollScrubMandala className="absolute -top-32 -right-32 size-96 text-gold/20" />
        <ScrollScrubMandala reverse className="absolute -bottom-32 -left-32 size-96 text-gold/20" />
        <div className="container-royal relative py-20 text-center sm:py-28">
          <h2 className="text-gold-metal tracking-royal font-heading text-3xl font-semibold uppercase sm:text-6xl">
            {t("final.title")}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-ivory/90">{t("final.text")}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <LinkButton href="/shop" size="lg">
              {t("final.cta1")} <ArrowRight className="size-4" />
            </LinkButton>
            <LinkButton href="/appointment" variant="outline-light" size="lg">
              <CalendarHeart className="size-4" /> {t("final.cta2")}
            </LinkButton>
          </div>
        </div>
      </section>

      {/* ── Newsletter ───────────────────────────────────── */}
      <section className="defer-render container-royal pt-20 pb-16 sm:pb-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="tracking-royal font-heading text-xl font-semibold text-maroon uppercase sm:text-2xl">
            {t("newsletter.title")}
          </h2>
          <p className="mt-3 text-ink-soft">{t("newsletter.text")}</p>
          <NewsletterForm
            labels={{
              placeholder: t("newsletter.placeholder"),
              cta: t("newsletter.cta"),
              success: t("newsletter.success"),
              invalid: t("newsletter.invalid"),
            }}
          />
        </div>
      </section>
    </>
  );
}

function ProductRow({
  eyebrow,
  title,
  products,
  viewAll,
}: {
  eyebrow: string;
  title: string;
  products: ProductCardData[];
  viewAll: { label: string; href: string };
}) {
  if (products.length === 0) return null;
  return (
    <section className="defer-render container-royal py-20 sm:py-28">
      <Reveal>
        <SectionHeading eyebrow={eyebrow} title={title} />
      </Reveal>
      <div className="scrollbar-none -mx-4 mt-12 flex snap-x gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.map((p, i) => (
          <Reveal key={p.slug} delay={i * 80} className="h-full w-[68%] shrink-0 snap-start sm:w-auto">
            <ProductCard product={p} />
          </Reveal>
        ))}
      </div>
      <div className="mt-12 text-center">
        <LinkButton href={viewAll.href} variant="outline">
          {viewAll.label} <ArrowRight className="size-3.5" />
        </LinkButton>
      </div>
    </section>
  );
}
