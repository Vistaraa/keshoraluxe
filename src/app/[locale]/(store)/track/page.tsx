import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/store/PageHeader";
import { getSiteMedia } from "@/lib/site-media";
import { TrackForm } from "./TrackForm";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ order?: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Track" });
  return { title: t("title"), robots: { index: false } };
}

export default async function TrackPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { order } = await searchParams;
  const [t, media] = await Promise.all([getTranslations("Track"), getSiteMedia()]);
  return (
    <IntlScope namespaces={["Track", "Order", "Timeline"]}>
    <>
      <PageHeader title={t("title")} subtitle={t("subtitle")} crumbs={[{ label: t("title") }]} banner={media.trackBanner || null} />
      <div className="container-royal max-w-3xl py-12">
        <TrackForm initialNumber={(order ?? "").toUpperCase().slice(0, 20)} />
        <p className="mt-8 text-sm text-ink-soft">
          <Link href="/account" className="text-maroon underline-offset-4 hover:underline">
            {t("signIn")}
          </Link>
        </p>
      </div>
    </>
    </IntlScope>
  );
}
