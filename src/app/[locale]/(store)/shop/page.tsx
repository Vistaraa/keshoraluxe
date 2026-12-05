import type { Metadata } from "next";
import { CalendarHeart, Crown, Gem, ShieldCheck } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { DarbarFrame, MandalaBand, SectionHeading } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductListing } from "@/components/store/ProductListing";
import { lib } from "@/lib/media-library";
import { getSiteMedia } from "@/lib/site-media";
import { parseFilters, type SearchParams } from "@/lib/filters";

// Filters live in the URL, so always render on request.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, media] = await Promise.all([getTranslations({ locale, namespace: "Shop" }), getSiteMedia()]);
  return pageMeta({
    locale,
    path: "/shop",
    title: t("title"),
    description: t("subtitle"),
    image: media.shopBanner || lib("showroom-and-craft", "gold-flat-lay"),
  });
}

export default async function ShopPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, media] = await Promise.all([getTranslations("Shop"), getSiteMedia()]);
  const seals = [
    { icon: ShieldCheck, label: t("royalBadge1") },
    { icon: Crown, label: t("royalBadge2") },
    { icon: Gem, label: t("royalBadge3") },
  ];

  return (
    <>
      <PageHeader
        eyebrow={t("royalEyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        crumbs={[{ label: t("title") }]}
        banner={media.shopBanner || null}
      >
        <ul className="mt-7 flex flex-wrap gap-2.5 sm:gap-3">
          {seals.map(({ icon: Icon, label }) => (
            <li
              key={label}
              className="inline-flex items-center gap-2 border border-gold/45 bg-maroon-950/75 px-3.5 py-1.5 font-heading text-[11px] tracking-[0.14em] text-gold-100 uppercase backdrop-blur-sm"
            >
              <Icon className="size-3.5 shrink-0 text-gold-300" strokeWidth={1.7} aria-hidden />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </PageHeader>

      <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />

      <ProductListing path="/shop" searchParams={sp} filters={parseFilters(sp)} showRoyalRibbon />

      <section className="container-royal pb-16 sm:pb-20">
        <MandalaBand className="mb-12" />
        <DarbarFrame className="bg-jaali bg-ivory-dark/80 text-center">
          <SectionHeading
            eyebrow={t("royalPledgeEyebrow")}
            title={t("royalPledgeTitle")}
            subtitle={t("royalPledgeBody")}
          />
          <LinkButton href="/appointment" variant="maroon" className="mt-7">
            <CalendarHeart className="size-4" aria-hidden />
            {t("royalCta")}
          </LinkButton>
        </DarbarFrame>
      </section>
    </>
  );
}
