import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CmsPage, cmsMetadata } from "@/components/store/CmsPage";
import { POLICY_SLUGS as POLICIES } from "@/lib/content";

export const revalidate = 3600;

export function generateStaticParams() {
  return POLICIES.map((slug) => ({ slug }));
}


type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  return POLICIES.includes(slug) ? cmsMetadata(slug, locale, `/policies/${slug}`) : {};
}

export default async function PolicyPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  if (!POLICIES.includes(slug)) notFound();
  return <CmsPage slug={slug} locale={locale} />;
}
