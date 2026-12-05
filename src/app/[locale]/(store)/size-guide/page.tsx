import { setRequestLocale } from "next-intl/server";
import { CmsPage, cmsMetadata } from "@/components/store/CmsPage";
import { SizeFinderTool } from "@/components/store/SizeFinderTool";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return cmsMetadata("size-guide", locale, "/size-guide");
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <CmsPage slug="size-guide" locale={locale} />
      <section className="container-royal max-w-3xl pb-16">
        <SizeFinderTool />
      </section>
    </>
  );
}
