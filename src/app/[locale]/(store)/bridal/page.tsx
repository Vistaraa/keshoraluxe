import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CalendarHeart } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame, Mandala, OrnamentDivider, SectionHeading } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { BridalSuiteBuilder } from "@/components/store/BridalSuiteBuilder";
import { ProductCard } from "@/components/store/ProductCard";
import { getCategories, listProducts } from "@/lib/catalog";
import { getStoreSettings } from "@/lib/settings";
import { getSiteMedia } from "@/lib/site-media";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { pageMeta } from "@/lib/seo";

export const revalidate = 120;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "BridalPage" });
  const media = await getSiteMedia();
  return pageMeta({ locale, path: "/bridal", title: t("title"), description: t("subtitle"), image: media.bridalBanner || undefined });
}

const LOOK = ["maang-tikka", "nath", "bridal-sets", "earrings", "bangles-kada"];

export default async function BridalPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [media, store, t, tHome, categories] = await Promise.all([
    getSiteMedia(),
    getStoreSettings(),
    getTranslations("BridalPage"),
    getTranslations("Home"),
    getCategories(locale),
  ]);
  const pieces = await listProducts({ collection: store.bridalCollectionSlug || "rajwadi-bridal" }, locale);
  const look = LOOK.map((s) => categories.find((c) => c.slug === s)).filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <>
      <PageHeader eyebrow={tHome("bridal.eyebrow")} title={t("title")} subtitle={t("subtitle")} crumbs={[{ label: t("title") }]} banner={media.bridalBanner || null} video={media.bridalVideo || null}>
        <LinkButton href="/appointment?type=bridal" className="mt-8">
          <CalendarHeart className="size-4" /> {tHome("bridal.cta")}
        </LinkButton>
      </PageHeader>

      <section className="container-royal py-16 sm:py-20">
        <SectionHeading eyebrow={t("piecesEyebrow")} title={t("piecesTitle")} />
        {pieces.items.length === 0 ? (
          <p className="mt-10 text-center text-ink-soft">{t("empty")}</p>
        ) : (
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {pieces.items.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <BridalSuiteBuilder pieces={pieces.items} />

      <section className="bg-jaali-dark relative overflow-hidden bg-maroon text-ivory">
        <div className="container-royal relative py-20">
          <p className="text-center font-display text-xl text-gold-200 italic">{tHome("journey.eyebrow")}</p>
          <h2 className="text-gold-metal tracking-royal mt-1 text-center font-heading text-2xl font-semibold uppercase sm:text-4xl">{tHome("journey.title")}</h2>
          <ol className="mt-12 grid gap-px overflow-hidden border border-gold/25 bg-gold/25 sm:grid-cols-2 lg:grid-cols-4">
            {(["s1", "s2", "s3", "s4"] as const).map((k, i) => (
              <li key={k} className="bg-maroon p-7">
                <span className="text-gold-metal font-heading text-5xl font-semibold">0{i + 1}</span>
                <h3 className="tracking-royal mt-5 font-heading text-sm font-semibold text-gold-200 uppercase">{tHome(`journey.${k}t`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/90">{tHome(`journey.${k}d`)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="bg-temple h-3 bg-maroon-950" />
      </section>

      {look.length > 0 && (
        <section className="container-royal py-16 sm:py-20">
          <SectionHeading eyebrow={t("lookEyebrow")} title={t("lookTitle")} />
          <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-5">
            {look.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="group block text-center">
                  <ArchFrame className="aspect-[3/4] w-full">
                    {c.image && <Image src={sizedImageSrc(c.image, 640)} alt="" fill sizes="(min-width: 1024px) 20vw, 50vw" unoptimized={isDirectImageSrc(c.image)} className="object-cover transition duration-700 group-hover:scale-105" />}
                  </ArchFrame>
                  <span className="mt-3 inline-flex items-center gap-1 font-display text-lg font-semibold text-maroon group-hover:text-kumkum">
                    {c.name} <ArrowRight className="size-4 opacity-0 transition group-hover:opacity-100" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-royal pb-14 text-center sm:pb-16">
        <div className="relative overflow-hidden border border-gold/40 bg-ivory-dark px-6 py-14">
          <Mandala spin className="absolute -top-24 -right-24 size-72 text-gold/15" />
          <p className="relative font-display text-2xl text-maroon">{tHome("bridal.text")}</p>
          <OrnamentDivider className="relative mt-6" />
          <LinkButton href="/appointment?type=bridal" size="lg" className="relative mt-8">
            {tHome("bridal.cta")}
          </LinkButton>
        </div>
      </section>
    </>
  );
}
