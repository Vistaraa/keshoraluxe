import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, CalendarHeart, Repeat, Scale, Truck } from "lucide-react";
import { ArchFrame, Mandala, OrnamentDivider, SectionHeading } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { getPage } from "@/lib/content";
import { Markdown } from "@/lib/markdown";
import { getSiteMedia } from "@/lib/site-media";
import { pageMeta } from "@/lib/seo";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "About" });
  return pageMeta({ locale, path: "/about", title: t("title"), description: t("intro") });
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tHome, story, media] = await Promise.all([getTranslations("About"), getTranslations("Home"), getPage("about", locale), getSiteMedia()]);
  const values = [
    { icon: BadgeCheck, t: "p1t", d: "p1d" },
    { icon: Scale, t: "p2t", d: "p2d" },
    { icon: Repeat, t: "p3t", d: "p3d" },
    { icon: Truck, t: "p4t", d: "p4d" },
  ];

  return (
    <>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} subtitle={t("intro")} crumbs={[{ label: t("eyebrow") }]} banner={media.aboutBanner || null} />

      {/* craft */}
      <section className="bg-jaali-dark relative overflow-hidden bg-maroon text-ivory">
        <div className="container-royal relative grid items-center gap-12 py-20 lg:grid-cols-2">
          <div className="relative mx-auto w-full max-w-sm">
            <Mandala spin className="absolute -inset-[18%] text-gold/20" />
            <ArchFrame className="aspect-[4/5] w-full" tone="light">
              {media.aboutStory && <Image src={media.aboutStory} alt="" fill sizes="384px" className="object-cover" />}
            </ArchFrame>
          </div>
          <div>
            <p className="font-display text-xl text-gold-200 italic">{t("craftEyebrow")}</p>
            <h2 className="text-gold-metal tracking-royal mt-2 font-heading text-3xl font-semibold uppercase sm:text-5xl">{t("craftTitle")}</h2>
            <OrnamentDivider tone="light" className="mt-5 justify-start" />
            <p className="mt-6 max-w-xl leading-relaxed text-ivory/90">{t("craftText")}</p>
            <ul className="mt-8 space-y-3">
              {(["craft1", "craft2", "craft3"] as const).map((k) => (
                <li key={k} className="flex items-center gap-3 text-ivory/90">
                  <span className="size-2 rotate-45 bg-gold-300" /> {t(k)}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="bg-temple h-3 bg-maroon-950" />
      </section>

      {/* owner's story — only once published in the admin */}
      {story?.isPublished && (
        <section className="container-royal max-w-3xl py-20">
          <SectionHeading title={story.title || t("storyTitle")} />
          <Markdown source={story.body} className="dropcap mt-10" locale={locale} />
        </section>
      )}

      {/* values */}
      <section className="border-y border-line bg-sandal/60">
        <div className="container-royal py-16">
          <SectionHeading title={t("valuesTitle")} />
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {values.map(({ icon: Icon, t: tk, d }) => (
              <li key={tk} className="text-center">
                <span className="relative mx-auto grid size-16 place-items-center rounded-full border border-gold/60 ring-4 ring-gold/15 ring-offset-2 ring-offset-sandal">
                  <Icon className="relative size-6 text-kumkum" strokeWidth={1.4} />
                </span>
                <h3 className="mt-4 font-heading text-sm font-semibold tracking-[0.12em] text-maroon uppercase">{tHome(`promise.${tk}`)}</h3>
                <p className="mx-auto mt-2 max-w-[15rem] text-sm text-ink-soft">{tHome(`promise.${d}`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-royal py-20 text-center">
        <p className="font-display text-xl text-kumkum italic">{tHome("appointment.eyebrow")}</p>
        <h2 className="tracking-royal mt-2 font-heading text-3xl font-semibold text-maroon uppercase">{tHome("appointment.title")}</h2>
        <p className="mx-auto mt-4 max-w-xl text-ink-soft">{tHome("appointment.text")}</p>
        <LinkButton href="/appointment" size="lg" className="mt-8">
          <CalendarHeart className="size-4" /> {tHome("appointment.store")}
        </LinkButton>
      </section>
    </>
  );
}
