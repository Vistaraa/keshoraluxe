import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { MessageCircle } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { getPage } from "@/lib/content";
import { Markdown, markdownToText } from "@/lib/markdown";
import { pageMeta } from "@/lib/seo";

/** Metadata for an editable page; drafts are kept out of search engines. */
export async function cmsMetadata(slug: string, locale: string, path: string): Promise<Metadata> {
  const page = await getPage(slug, locale);
  if (!page) return {};
  return pageMeta({
    locale,
    path,
    title: page.title,
    description: page.isPublished ? page.seoDesc || markdownToText(page.body) : undefined,
    noindex: !page.isPublished,
  });
}

/** Renders an admin-editable page. Unpublished pages show a "being finalised" notice, never the draft text. */
export async function CmsPage({ slug, locale, crumbs = [] }: { slug: string; locale: string; crumbs?: { label: string; href?: string }[] }) {
  const page = await getPage(slug, locale);
  if (!page) notFound();
  const [t, tf, format] = await Promise.all([getTranslations("CmsPage"), getTranslations("Footer"), getFormatter()]);

  return (
    <>
      <PageHeader title={page.title} crumbs={[...crumbs, { label: page.title }]} />
      <div className="container-royal max-w-3xl py-12 sm:py-16">
        {page.isPublished ? (
          <>
            <Markdown source={page.body} locale={locale} />
            <p className="mt-12 border-t border-line pt-4 text-xs text-ink-soft">{t("updated", { date: format.dateTime(page.updatedAt, { dateStyle: "long" }) })}</p>
          </>
        ) : (
          <div className="border border-gold/50 bg-ivory-dark p-8 text-center">
            <p className="font-display text-2xl text-maroon">{t("draftTitle")}</p>
            <p className="mx-auto mt-3 max-w-md text-ink-soft">{t("draftText")}</p>
            <LinkButton href="/contact" variant="maroon" className="mt-6">
              <MessageCircle className="size-4" /> {tf("contactUs")}
            </LinkButton>
          </div>
        )}
      </div>
    </>
  );
}
