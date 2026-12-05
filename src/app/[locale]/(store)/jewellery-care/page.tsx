import { setRequestLocale } from "next-intl/server";
import { CmsPage, cmsMetadata } from "@/components/store/CmsPage";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return cmsMetadata("jewellery-care", locale, "/jewellery-care");
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <CmsPage slug="jewellery-care" locale={locale} />;
}
