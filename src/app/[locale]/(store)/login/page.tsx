import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mandala, OrnamentDivider } from "@/components/royal";
import { getCustomer, localePath, safeNext } from "@/lib/shop/customer";
import { LoginFlow } from "./LoginFlow";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });
  return { title: t("title"), robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { next } = await searchParams;
  // `next` is a path without the locale prefix (the i18n router adds it).
  const target = safeNext(next);
  if (await getCustomer()) redirect(localePath(locale, target));
  const t = await getTranslations("Auth");

  return (
    <IntlScope namespaces={["Auth"]}>
    <section className="bg-jaali relative flex flex-1 flex-col justify-center overflow-hidden bg-ivory-dark pt-12 pb-16 sm:pt-16 sm:pb-20">
      <Mandala spin className="absolute -top-40 -right-40 size-[30rem] text-gold/15" />
      <div className="container-royal relative">
        <div className="mx-auto max-w-md border border-gold/40 bg-ivory p-8 shadow-[0_30px_60px_-30px_rgba(61,8,18,.35)] sm:p-10">
          <h1 className="tracking-royal text-center font-heading text-2xl font-semibold text-maroon uppercase">{t("title")}</h1>
          <OrnamentDivider className="mt-4" />
          <p className="mt-4 mb-8 text-center text-sm leading-relaxed text-ink-soft">{t("subtitle")}</p>
          <LoginFlow next={target} />
        </div>
      </div>
    </section>
    </IntlScope>
  );
}
