import { getTranslations, setRequestLocale } from "next-intl/server";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { getFaqs } from "@/lib/content";
import { inline, markdownToText } from "@/lib/markdown";
import { jsonLd, pageMeta } from "@/lib/seo";
import { Plus } from "lucide-react";

export const revalidate = 3600;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "FaqPage" });
  return pageMeta({ locale, path: "/faq", title: t("title"), description: t("subtitle") });
}

const ORDER = ["pricing", "quality", "orders", "general"];

export default async function FaqPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, faqs] = await Promise.all([getTranslations("FaqPage"), getFaqs(locale)]);
  const groups = ORDER.map((c) => ({ c, items: faqs.filter((f) => f.category === c) })).filter((g) => g.items.length);
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: markdownToText(f.a, 1000) } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <PageHeader title={t("title")} subtitle={t("subtitle")} crumbs={[{ label: t("title") }]} />
      <div className="container-royal max-w-3xl py-12">
        {groups.map((g) => (
          <section key={g.c} className="mb-12">
            <h2 className="tracking-royal mb-2 font-heading text-sm font-semibold text-kumkum uppercase">{t(`cat_${g.c}` as "cat_pricing")}</h2>
            <div className="divide-y divide-line border-y border-line">
              {g.items.map((f) => (
                <details key={f.id} className="group py-1">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-xl font-semibold text-maroon focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/60 text-gold-text transition group-open:rotate-45 group-open:bg-maroon group-open:text-gold-200">
                      <Plus className="size-4" aria-hidden />
                    </span>
                  </summary>
                  <p className="pb-6 leading-relaxed text-ink-soft">{inline(f.a, f.id, locale)}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <div className="border border-gold/50 bg-ivory-dark p-8 text-center">
          <p className="font-display text-2xl text-maroon">{t("still")}</p>
          <p className="mt-2 text-ink-soft">{t("stillText")}</p>
          <LinkButton href="/contact" variant="maroon" className="mt-6">
            {t("contact")}
          </LinkButton>
        </div>
      </div>
    </>
  );
}
