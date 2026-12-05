import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame } from "@/components/royal";
import { PageHeader } from "@/components/store/PageHeader";
import { Reveal } from "@/components/store/Reveal";
import { getCollections } from "@/lib/catalog";
import { getSiteMedia } from "@/lib/site-media";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";

type Props = { params: Promise<{ locale: string }> };

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Shop" });
  return pageMeta({ locale, path: "/collections", title: t("collectionsTitle"), description: t("collectionsSubtitle") });
}

export default async function CollectionsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tc, collections, media] = await Promise.all([
    getTranslations("Shop"),
    getTranslations("Common"),
    getCollections(locale),
    getSiteMedia(),
  ]);

  return (
    <>
      <PageHeader
        title={t("collectionsTitle")}
        subtitle={t("collectionsSubtitle")}
        crumbs={[{ label: t("collectionsTitle") }]}
        banner={media.collectionsBanner || null}
      />
      <div className="container-royal grid gap-x-6 gap-y-14 py-14 sm:grid-cols-2 lg:grid-cols-3">
        {collections.map((c, i) => (
          <Reveal key={c.slug} delay={(i % 3) * 70}>
            <Link href={`/collections/${c.slug}`} className="group block text-center">
              <ArchFrame className="aspect-[4/5] w-full">
                {c.image && (
                  <Image
                    src={sizedImageSrc(c.image, 640)}
                    alt=""
                    fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    unoptimized={isDirectImageSrc(c.image)}
                    className="object-cover transition duration-700 ease-[var(--ease-royal)] group-hover:scale-105"
                  />
                )}
              </ArchFrame>
              <h2 className="tracking-royal mt-5 font-heading text-lg font-semibold text-maroon uppercase">{c.name}</h2>
              <p className="mt-1 font-display text-lg text-ink-soft italic">{c.description}</p>
              <span className="mt-3 inline-flex items-center gap-2 text-xs tracking-[0.2em] text-kumkum uppercase">
                {tc("explore")} · {tc("pieces", { count: c.count })}{" "}
                <ArrowRight className="size-3.5 transition-transform duration-300 ease-[var(--ease-royal)] group-hover:translate-x-1.5" />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </>
  );
}
