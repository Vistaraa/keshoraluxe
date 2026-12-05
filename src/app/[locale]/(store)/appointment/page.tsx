import type { Metadata } from "next";
import Image from "next/image";
import { IntlScope } from "@/components/IntlScope";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, Crown, MapPin, Phone } from "lucide-react";
import { ArchFrame, CornerFlourish, Lotus, Mandala, MandalaBand } from "@/components/royal";
import { PageHeader } from "@/components/store/PageHeader";
import { lib } from "@/lib/media-library";
import { getStoreSettings } from "@/lib/settings";
import { upcomingDates } from "@/lib/shop/slots";
import { getSiteMedia } from "@/lib/site-media";
import { AppointmentForm } from "./AppointmentForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ mode?: string; product?: string; type?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, media] = await Promise.all([getTranslations({ locale, namespace: "Appointment" }), getSiteMedia()]);
  return pageMeta({
    locale,
    path: "/appointment",
    title: t("title"),
    description: t("subtitle"),
    image: media.appointmentBanner || lib("showroom-and-craft", "kundan-pieces-flat-lay"),
  });
}

export default async function AppointmentPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, tf, store, media] = await Promise.all([getTranslations("Appointment"), getTranslations("Footer"), getStoreSettings(), getSiteMedia()]);
  const phone = store.phone?.trim();

  return (
    <IntlScope namespaces={["Appointment"]}>
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        crumbs={[{ label: t("title") }]}
        banner={media.appointmentBanner || null}
      >
        <p className="mt-6 inline-flex items-center gap-2 border border-gold/45 bg-maroon-950/75 px-3.5 py-1.5 font-heading text-[11px] tracking-[0.14em] text-gold-100 uppercase backdrop-blur-sm">
          <Crown className="size-3.5 text-gold-300" aria-hidden />
          {t("privateSeal")}
        </p>
      </PageHeader>
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />

      <div className="container-royal grid gap-10 py-12 lg:grid-cols-[1.35fr_1fr] lg:items-start lg:gap-14 lg:py-16 [&>*]:min-w-0">
        <AppointmentForm
          dates={upcomingDates(store.closedWeekdays, 21)}
          initialMode={sp.mode === "video" ? "VIDEO" : "STORE"}
          productSku={(sp.product ?? "").toUpperCase().slice(0, 40)}
          interest={sp.type === "bridal" ? "bridal" : ""}
        />

        <aside className="space-y-6 lg:sticky lg:top-36">
          <div className="relative hidden overflow-hidden border border-gold/65 bg-ivory-dark/90 p-5 shadow-[var(--shadow-float)] lg:block">
            <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px z-10 size-10 text-gold" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px z-10 size-10 rotate-90 text-gold" />
            <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px z-10 size-10 rotate-180 text-gold" />
            <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px z-10 size-10 -rotate-90 text-gold" />
            <Mandala spin className="pointer-events-none absolute -top-14 -right-14 size-64 text-gold/15" />
            <ArchFrame className="relative aspect-[4/5] w-full">
              {media.appointmentImage && <Image src={media.appointmentImage} alt="" fill sizes="384px" className="object-cover" />}
            </ArchFrame>
          </div>

          <div className="bg-jaali-dark relative border border-gold/65 bg-maroon p-6 text-ivory shadow-[var(--shadow-float)]">
            <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />
            <h2 className="text-gold-metal tracking-royal relative flex items-center gap-2 border-b border-gold/30 pb-3 font-heading text-xs font-semibold uppercase">
              <Lotus className="h-3.5 shrink-0 text-gold-300" />
              {t("salonDetailsTitle")}
            </h2>
            <ul className="relative mt-4 space-y-3.5 text-sm text-ivory/90">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden />
                <span className="leading-relaxed whitespace-pre-line">{store.address || tf("address")}</span>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden />
                <span>{store.hours || tf("hours")}</span>
              </li>
              {phone && (
                <li className="flex gap-3">
                  <Phone className="mt-0.5 size-4 shrink-0 text-gold-300" aria-hidden />
                  <a href={`tel:${phone.replace(/\s+/g, "")}`} className="text-gold-200 underline-offset-4 hover:underline">
                    {phone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </aside>
      </div>

      <MandalaBand className="pb-14" />
    </>
    </IntlScope>
  );
}
