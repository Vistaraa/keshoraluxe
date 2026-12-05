import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductListing } from "@/components/store/ProductListing";
import { getCategories } from "@/lib/catalog";
import { parseFilters, type SearchParams } from "@/lib/filters";

type Props = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<SearchParams> };

export const dynamic = "force-dynamic";

async function findCategory(slug: string, locale: string) {
  return (await getCategories(locale)).find((c) => c.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const category = await findCategory(slug, locale);
  if (!category) return {};
  const t = await getTranslations({ locale, namespace: "Shop" });
  return pageMeta({ locale, path: `/category/${slug}`, title: category.name, description: category.description || t("subtitle"), image: category.image });
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const category = await findCategory(slug, locale);
  if (!category) notFound();
  const sp = await searchParams;
  const t = await getTranslations("Shop");

  return (
    <>
      <PageHeader
        eyebrow={t("title")}
        title={category.name}
        subtitle={category.description || t("subtitle")}
        crumbs={[{ label: t("title"), href: "/shop" }, { label: category.name }]}
        image={category.image}
        banner={category.banner}
      />
      <ProductListing
        path={`/category/${slug}`}
        searchParams={sp}
        filters={{ ...parseFilters(sp), category: slug }}
        lock="category"
        activeCategory={slug}
      />
    </>
  );
}
