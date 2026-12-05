import type { Metadata } from "next";
import { ArrowRight, Crown, Gift, Heart, Sparkles, UserCheck } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { CornerFlourish, Lotus, OrnamentDivider, SectionHeading } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductCard } from "@/components/store/ProductCard";
import { listProducts } from "@/lib/catalog";
import { PRICE_BUCKETS } from "@/lib/filters";
import { pageMeta } from "@/lib/seo";
import { getSiteMedia } from "@/lib/site-media";

export const revalidate = 180;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Nav" });
  return pageMeta({
    locale,
    path: "/gifts",
    title: t("gifts"),
    description: "Curated gold, kundan and polki gifts for brides, grooms, mothers and royal milestones — BIS hallmarked with velvet gift packaging.",
  });
}

export default async function GiftsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [tNav, media, giftPieces] = await Promise.all([
    getTranslations("Nav"),
    getSiteMedia(),
    listProducts({ occasion: "gifting" }, locale),
  ]);

  const recipients = [
    {
      title: "For the Bride",
      eyebrow: "Heirloom Trousseau",
      text: "Polki chokers, jadau jhumkas and ceremonial kadas crafted for wedding celebrations.",
      href: "/shop?occasion=wedding",
      icon: Crown,
    },
    {
      title: "For the Groom",
      eyebrow: "Men's Royal Edit",
      text: "Signature gold kadas, sherwani kalgi brooches, chains and signet rings.",
      href: "/shop?gender=MEN",
      icon: UserCheck,
    },
    {
      title: "For Mother & Family",
      eyebrow: "Timeless Grace",
      text: "Lightweight 22K daily necklaces, pearl drops and temple earrings made to cherish.",
      href: "/shop?occasion=daily",
      icon: Heart,
    },
    {
      title: "Festive & Milestone Shagun",
      eyebrow: "Ready to Dispatch",
      text: "In-vault hallmarked gold & silver pieces ready to ship in velvet gifting boxes.",
      href: "/shop?ready=1&occasion=festive",
      icon: Sparkles,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Velvet Keepsake Gifting"
        title={tNav("gifts")}
        subtitle="BIS hallmarked gold gifts chosen by recipient, milestone and budget — delivered insured in royal suede packaging."
        crumbs={[{ label: tNav("gifts") }]}
        banner={media.bridalBanner || null}
      />
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />

      <section className="container-royal py-14 sm:py-16">
        <SectionHeading eyebrow="Shop by Recipient" title="Curated For Every Loved One" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {recipients.map(({ title, eyebrow, text, href, icon: Icon }) => (
            <Link
              key={title}
              href={href}
              className="group bg-jaali relative flex flex-col border border-gold/55 bg-ivory-dark/80 p-6 transition hover:-translate-y-1 hover:border-gold hover:shadow-[var(--shadow-float)]"
            >
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-6 text-gold/75" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-6 rotate-90 text-gold/75" />
              <span className="grid size-11 place-items-center rounded-full border border-gold/60 bg-maroon text-gold-200">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-4 font-heading text-[10px] tracking-[0.18em] text-gold-text uppercase">{eyebrow}</p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-maroon group-hover:text-kumkum">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{text}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">
                Explore <ArrowRight className="size-3.5 transition group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-gold/40 bg-maroon py-14 text-ivory">
        <div className="container-royal flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 font-heading text-xs tracking-[0.18em] text-gold-300 uppercase">
              <Gift className="size-4" /> Digital Shagun E-Voucher
            </p>
            <h2 className="text-gold-metal mt-1 font-heading text-2xl font-semibold uppercase sm:text-3xl">
              Let Them Choose Their Heirloom
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ivory/85">
              Send an instant Keshora Shagun Gift Card from ₹5,000 to ₹1,01,000 — redeemable across all hallmarked gold, kundan & polki jewellery online or at checkout.
            </p>
          </div>
          <LinkButton href="/gift-cards" variant="gold" size="lg">
            Send a Shagun Gift Card <ArrowRight className="size-4" />
          </LinkButton>
        </div>
      </section>

      <section className="container-royal py-14 sm:py-16">
        <h2 className="flex items-center justify-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> {tNav("shopByPrice")}
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {PRICE_BUCKETS.map((b) => (
            <Link
              key={b.key}
              href={`/shop?occasion=gifting${b.min ? `&min=${b.min}` : ""}${b.max ? `&max=${b.max}` : ""}`}
              className="border border-gold/55 bg-ivory-dark px-5 py-4 text-center font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase transition hover:border-gold hover:bg-sandal"
            >
              {tNav(`price.${b.key}`)}
            </Link>
          ))}
        </div>

        {giftPieces.items.length > 0 && (
          <>
            <OrnamentDivider className="my-12" />
            <SectionHeading eyebrow="Ready to Gift" title="Handpicked Treasures" />
            <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
              {giftPieces.items.slice(0, 8).map((p) => (
                <li key={p.slug}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
