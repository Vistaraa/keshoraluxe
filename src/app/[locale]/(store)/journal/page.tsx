import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame } from "@/components/royal";
import { PageHeader } from "@/components/store/PageHeader";
import { Reveal } from "@/components/store/Reveal";
import { getPosts } from "@/lib/content";
import { pageMeta } from "@/lib/seo";
import { getSiteMedia } from "@/lib/site-media";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Journal" });
  return pageMeta({ locale, path: "/journal", title: t("title"), description: t("subtitle") });
}

export default async function JournalPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, format, posts, media] = await Promise.all([getTranslations("Journal"), getFormatter(), getPosts(locale), getSiteMedia()]);
  return (
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} crumbs={[{ label: t("title") }]} banner={media.journalBanner || null} />
      <div className="container-royal py-14">
        {posts.length === 0 ? (
          <p className="py-16 text-center font-display text-2xl text-maroon">{t("empty")}</p>
        ) : (
          <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.slug}>
                <Reveal delay={(i % 3) * 70}>
                  <Link href={`/journal/${p.slug}`} className="group block focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2">
                    <ArchFrame className="aspect-[4/3] w-full">
                      {p.cover && <Image src={p.cover} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" unoptimized={p.cover.endsWith(".svg")} className="object-cover transition duration-700 ease-[var(--ease-royal)] group-hover:scale-105" />}
                    </ArchFrame>
                    <p className="mt-4 text-xs tracking-wider text-gold-text uppercase">{format.dateTime(p.publishedAt, { dateStyle: "medium" })}</p>
                    <h2 className="mt-1 font-display text-2xl leading-snug font-semibold text-maroon transition-colors group-hover:text-kumkum">{p.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{p.excerpt}</p>
                    <span className="mt-3 inline-flex items-center gap-2 text-xs tracking-[0.2em] text-kumkum uppercase">
                      {t("read")}{" "}
                      <ArrowRight className="size-3.5 transition-transform duration-300 ease-[var(--ease-royal)] group-hover:translate-x-1.5" />
                    </span>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
