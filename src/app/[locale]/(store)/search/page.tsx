import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductListing } from "@/components/store/ProductListing";
import { parseFilters, type SearchParams } from "@/lib/filters";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

// Filters live in the URL, so always render on request.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Search" });
  return { title: t("title"), robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const [t, tNav] = await Promise.all([getTranslations("Search"), getTranslations("Nav")]);
  const q = filters.q ?? "";

  return (
    <>
      <PageHeader
        title={q ? t("resultsFor", { q }) : t("prompt")}
        crumbs={[{ label: t("title") }]}
        subtitle={q ? undefined : t("tryThese")}
      >
        <form action="" method="get" role="search" className="mt-8 flex max-w-xl border border-gold bg-ivory focus-within:border-gold-600 focus-within:ring-2 focus-within:ring-gold/30">
          <label htmlFor="q" className="sr-only">
            {tNav("search")}
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={tNav("searchPlaceholder")}
            className="min-h-12 min-w-0 flex-1 bg-transparent px-4 py-3 text-base text-ink outline-none placeholder:text-ink-soft/80 sm:text-sm"
          />
          <button
            type="submit"
            className={cn("grid min-h-12 w-14 place-items-center bg-maroon text-gold-200 transition hover:bg-kumkum", FOCUS_RING)}
            aria-label={tNav("search")}
          >
            <Search className="size-5" aria-hidden />
          </button>
        </form>
      </PageHeader>
      {q && <ProductListing path="/search" searchParams={sp} filters={filters} />}
    </>
  );
}
