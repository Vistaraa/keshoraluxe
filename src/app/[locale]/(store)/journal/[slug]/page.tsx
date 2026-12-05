import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ArchFrame, OrnamentDivider } from "@/components/royal";
import { Breadcrumbs } from "@/components/store/PageHeader";
import { getPost } from "@/lib/content";
import { Markdown } from "@/lib/markdown";
import { jsonLd, localizedPath, pageMeta, SITE_URL } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale, slug } = await params;
  const post = await getPost(slug, locale);
  if (!post) return {};
  return pageMeta({ locale, path: `/journal/${slug}`, title: post.title, description: post.excerpt, image: post.cover, type: "article" });
}

export default async function PostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await getPost(slug, locale);
  if (!post) notFound();
  const [t, format] = await Promise.all([getTranslations("Journal"), getFormatter()]);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    inLanguage: locale,
    mainEntityOfPage: `${SITE_URL}${localizedPath(locale, `/journal/${slug}`)}`,
    ...(post.cover && { image: post.cover.startsWith("http") ? post.cover : `${SITE_URL}${post.cover}` }),
    author: { "@type": "Organization", name: "Keshora Luxe" },
    publisher: { "@type": "Organization", name: "Keshora Luxe", logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/logo-full.png` } },
  };

  return (
    <article className="container-royal max-w-3xl py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(article)} />
      <Breadcrumbs items={[{ label: t("title"), href: "/journal" }, { label: post.title }]} />
      <p className="mt-8 text-xs tracking-wider text-gold-text uppercase">{t("published", { date: format.dateTime(post.publishedAt, { dateStyle: "long" }) })}</p>
      <h1 className="mt-2 font-display text-4xl leading-tight font-semibold text-maroon sm:text-5xl">{post.title}</h1>
      <p className="mt-4 text-lg leading-relaxed text-ink-soft">{post.excerpt}</p>
      <OrnamentDivider className="mt-6 justify-start" />
      {post.cover && (
        <ArchFrame className="mx-auto mt-10 aspect-[16/10] w-full">
          <Image src={post.cover} alt="" fill sizes="(min-width: 768px) 768px, 100vw" priority unoptimized={post.cover.endsWith(".svg")} className="object-cover" />
        </ArchFrame>
      )}
      <Markdown source={post.body} className="dropcap mt-10" locale={locale} />
    </article>
  );
}
