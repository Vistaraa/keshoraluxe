import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/store/PageHeader";
import { pageMeta } from "@/lib/seo";
import { GiftCardForm } from "./GiftCardForm";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Nav" });
  return pageMeta({
    locale,
    path: "/gift-cards",
    title: t("giftCards"),
    description: "Send instant digital Keshora Luxe Shagun Gift Cards redeemable toward hallmarked gold, kundan and polki jewellery.",
  });
}

export default async function GiftCardsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Nav");

  return (
    <>
      <PageHeader
        eyebrow="Auspicious Digital Gifting"
        title={t("giftCards")}
        subtitle="Instant Shagun vouchers in ₹5,000 to ₹1,01,000 — never expires on festive gold & heirloom dreams."
        crumbs={[{ label: t("giftCards") }]}
      />
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />
      <div className="container-royal max-w-3xl py-12 sm:py-16">
        <GiftCardForm />
      </div>
    </>
  );
}
