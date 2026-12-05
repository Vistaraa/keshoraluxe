import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductListing } from "@/components/store/ProductListing";
import { getCollections } from "@/lib/catalog";
import { parseFilters, type SearchParams } from "@/lib/filters";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SearchParams> };

export const dynamic = "force-dynamic";

async function findCollection(slug: string, locale: string) {
  return (await getCollections(locale)).find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const collection = await findCollection(slug, locale);
  return collection ? pageMeta({ locale, path: `/collections/${slug}`, title: collection.name, description: collection.description, image: collection.image }) : {};
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const collection = await findCollection(slug, locale);
  if (!collection) notFound();
  const sp = await searchParams;
  const t = await getTranslations("Shop");

  return (
    <>
      <PageHeader
        eyebrow={t("collectionsTitle")}
        title={collection.name}
        subtitle={collection.description}
        crumbs={[{ label: t("collectionsTitle"), href: "/collections" }, { label: collection.name }]}
        image={collection.image}
        banner={collection.banner}
      />
      <ProductListing
        path={`/collections/${slug}`}
        searchParams={sp}
        filters={{ ...parseFilters(sp), collection: slug }}
        lock="collection"
      />
    </>
  );
}
