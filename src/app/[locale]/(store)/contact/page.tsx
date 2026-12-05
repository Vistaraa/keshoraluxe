import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { pageMeta } from "@/lib/seo";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader } from "@/components/store/PageHeader";
import { getStoreSettings } from "@/lib/settings";
import { getSiteMedia } from "@/lib/site-media";
import { ContactForm } from "./ContactForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ type?: string; product?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Contact" });
  return pageMeta({ locale, path: "/contact", title: t("title"), description: t("subtitle") });
}

const TYPES = ["CONTACT", "BRIDAL", "CUSTOM_DESIGN", "PRODUCT"] as const;

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const [t, tf, store, media] = await Promise.all([getTranslations("Contact"), getTranslations("Footer"), getStoreSettings(), getSiteMedia()]);
  const type = TYPES.find((x) => x === sp.type?.toUpperCase()) ?? (sp.product ? "PRODUCT" : "CONTACT");
  const row = "flex gap-3 border-b border-line py-4 text-sm";

  return (
    <IntlScope namespaces={["Contact"]}>
    <>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} crumbs={[{ label: t("title") }]} banner={media.contactBanner || null} />
      <div className="container-royal grid gap-12 py-12 lg:grid-cols-[1.4fr_1fr] lg:py-16">
        <ContactForm initialType={type} productSku={(sp.product ?? "").toUpperCase().slice(0, 40)} />
        <aside>
          <h2 className="tracking-royal mb-2 font-heading text-sm font-semibold text-maroon uppercase">{t("visit")}</h2>
          <ul>
            <li className={row}>
              <MapPin className="size-4 shrink-0 text-gold-text" aria-hidden />
              <span>
                <span className="whitespace-pre-line">{store.address || tf("address")}</span>
                {store.mapUrl && (
                  <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block text-kumkum underline-offset-4 hover:underline">
                    {t("directions")} →
                  </a>
                )}
              </span>
            </li>
            <li className={row}>
              <Clock className="size-4 shrink-0 text-gold-text" aria-hidden /> {store.hours || tf("hours")}
            </li>
            {store.phone && (
              <li className={row}>
                <Phone className="size-4 shrink-0 text-gold-text" aria-hidden />
                <a href={`tel:${store.phone.replace(/[^\d+]/g, "")}`} className="hover:text-kumkum">
                  {t("call")} · {store.phone}
                </a>
              </li>
            )}
            {store.whatsapp && (
              <li className={row}>
                <MessageCircle className="size-4 shrink-0 text-[#1f9e55]" />
                <a href={`https://wa.me/${store.whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-kumkum">
                  {t("whatsapp")}
                </a>
              </li>
            )}
          </ul>
        </aside>
      </div>
    </>
    </IntlScope>
  );
}
