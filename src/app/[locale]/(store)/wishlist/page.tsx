import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrnamentDivider } from "@/components/royal";
import { WishlistGrid } from "./WishlistGrid";

type Props = { params: Promise<{ locale: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Wishlist" });
  return { title: t("title"), robots: { index: false } };
}

export default async function WishlistPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Wishlist");
  return (
    <IntlScope namespaces={["Wishlist"]}>
    <div className="container-royal py-10 sm:py-14">
      <h1 className="tracking-royal font-heading text-3xl font-semibold text-maroon uppercase sm:text-4xl">{t("title")}</h1>
      <OrnamentDivider className="mt-4 justify-start" />
      <WishlistGrid />
    </div>
    </IntlScope>
  );
}
