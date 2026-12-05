import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { IntlScope } from "@/components/IntlScope";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { fontVariables } from "@/lib/fonts";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: t("title"), template: `%s · Keshora Luxe` },
    description: t("description"),
  };
}

export const viewport: Viewport = {
  themeColor: "#5B0E1A",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <html
      lang={locale}
      className={fontVariables}
      // the palace-door script sets data-door before React hydrates
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col">
        <IntlScope>{children}</IntlScope>
      </body>
    </html>
  );
}
