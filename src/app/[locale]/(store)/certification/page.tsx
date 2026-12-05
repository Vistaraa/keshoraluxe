import { BadgeCheck, ShieldCheck, Smartphone } from "lucide-react";
import { setRequestLocale } from "next-intl/server";
import { CmsPage, cmsMetadata } from "@/components/store/CmsPage";
import { PackagingShowcase } from "@/components/store/PackagingShowcase";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  return cmsMetadata("certification", locale, "/certification");
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const steps = [
    {
      icon: BadgeCheck,
      title: "1. Look for the 6-Digit Alphanumeric HUID",
      text: "Every Keshora gold piece carries a laser-etched 6-character BIS HUID stamp alongside purity grade (e.g. 22K916).",
    },
    {
      icon: Smartphone,
      title: "2. Verify in the Official BIS Care App",
      text: "Open 'Verify HUID' inside the Government of India BIS Care app to view jeweller registration, article type & exact hallmarked purity.",
    },
    {
      icon: ShieldCheck,
      title: "3. Zero-Deduction Lifetime Exchange & Insured Transit",
      text: "Present your piece and invoice anytime for 100% prevailing gold-rate value exchange, backed by full transit insurance during shipping.",
    },
  ];

  return (
    <>
      <CmsPage slug="certification" locale={locale} />
      <section className="container-royal max-w-4xl space-y-10 pb-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }) => (
            <div key={title} className="border border-gold/50 bg-ivory-dark/80 p-5">
              <Icon className="size-6 text-kumkum" strokeWidth={1.5} aria-hidden />
              <h2 className="mt-3 font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">{title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
        </div>
        <PackagingShowcase title="Royal Unboxing, Authenticity & Transit Coverage" />
      </section>
    </>
  );
}
