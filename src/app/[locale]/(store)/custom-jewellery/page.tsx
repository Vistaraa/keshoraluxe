import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/store/PageHeader";
import { pageMeta } from "@/lib/seo";
import { getSiteMedia } from "@/lib/site-media";
import { CustomStudioForm } from "./CustomStudioForm";

export const revalidate = 300;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, media] = await Promise.all([getTranslations({ locale, namespace: "Custom" }), getSiteMedia()]);
  return pageMeta({
    locale,
    path: "/custom-jewellery",
    title: t("title"),
    description: t("subtitle"),
    image: media.bridalBanner || undefined,
  });
}

export default async function CustomJewelleryPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, media] = await Promise.all([getTranslations("Custom"), getSiteMedia()]);

  const steps = [
    { n: "01", title: "Share Your Vision", text: "Select jewellery category, purity, budget, and upload inspiration sketches or photos." },
    { n: "02", title: "48–72 Hr CAD / Sketch Proof", text: "Our master designers craft detailed proportion & stone placement proofs for your approval." },
    { n: "03", title: "Royal Handcrafting & Hallmarking", text: "Forged by heirloom karigars, BIS HUID stamped, and delivered fully insured to your door." },
  ];

  return (
    <IntlScope namespaces={["Custom", "Contact"]}>
      <>
        <PageHeader
          eyebrow={t("eyebrow")}
          title={t("title")}
          subtitle={t("subtitle")}
          crumbs={[{ label: t("title") }]}
          banner={media.bridalBanner || null}
        />
        <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />

        <div className="container-royal py-12 sm:py-16">
          <ol className="mb-10 grid gap-4 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="border border-gold/45 bg-ivory-dark/70 p-5">
                <span className="text-gold-metal font-heading text-3xl font-semibold">{s.n}</span>
                <h2 className="mt-2 font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">{s.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>

          <CustomStudioForm />
        </div>
      </>
    </IntlScope>
  );
}
