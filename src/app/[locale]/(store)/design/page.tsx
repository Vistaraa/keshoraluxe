import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArchFrame, CornerFlourish, Lotus, Mandala, OrnamentDivider, PalaceSkyline, Paisley, SectionHeading } from "@/components/royal";
import { Button } from "@/components/ui/Button";
import { PriceBreakupTable } from "@/components/store/PriceBreakupTable";
import { ProductCard } from "@/components/store/ProductCard";
import { requireAdmin } from "@/lib/admin/auth";
import { getShowcaseProduct, listProducts } from "@/lib/catalog";
import { TAXONOMY_MEDIA } from "@/lib/sample-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Design System", robots: { index: false } };

const SWATCHES = [
  { name: "Royal Gold", hex: "#C9A24A", cls: "bg-gold" },
  { name: "Gold 300", hex: "#E6C36A", cls: "bg-gold-300" },
  { name: "Gold 700", hex: "#8B6914", cls: "bg-gold-700" },
  { name: "Maroon", hex: "#5B0E1A", cls: "bg-maroon" },
  { name: "Kumkum", hex: "#7A1424", cls: "bg-kumkum" },
  { name: "Maroon 950", hex: "#2C050C", cls: "bg-maroon-950" },
  { name: "Ivory", hex: "#FBF6EC", cls: "bg-ivory" },
  { name: "Sandal", hex: "#F3E6CC", cls: "bg-sandal" },
  { name: "Emerald", hex: "#0F4C3A", cls: "bg-emerald" },
  { name: "Ink", hex: "#2A1A12", cls: "bg-ink" },
];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-14">
      <h2 className="tracking-royal mb-8 flex items-center gap-3 font-heading text-sm font-semibold text-kumkum uppercase">
        <Lotus className="h-4 text-gold" /> {title}
      </h2>
      {children}
    </section>
  );
}

export default async function DesignPage({ params }: { params: Promise<{ locale: string }> }) {
  if (process.env.NODE_ENV === "production") await requireAdmin();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Design");

  const [demo, { items }] = await Promise.all([getShowcaseProduct(locale), listProducts({}, locale)]);

  return (
    <div className="container-royal pt-14">
      <SectionHeading as="h1" eyebrow="Keshora Luxe" title={t("title")} subtitle={t("subtitle")} />

      <Block title="Logo">
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="grid place-items-center bg-ivory-dark p-8">
            <Image src="/brand/logo-full.png" alt="Full logo" width={640} height={553} className="h-40 w-auto" />
          </div>
          <div className="bg-jaali-dark grid place-items-center bg-maroon p-8">
            <Image src="/brand/logo-full.png" alt="Full logo on maroon" width={640} height={553} className="h-40 w-auto" />
          </div>
          <div className="grid place-items-center gap-6 bg-maroon-950 p-8">
            <Image src="/brand/monogram.png" alt="CK monogram" width={480} height={349} className="h-20 w-auto" />
            <Image src="/brand/wordmark.png" alt="Wordmark" width={720} height={173} className="h-10 w-auto" />
          </div>
        </div>
      </Block>

      <Block title="Colours">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {SWATCHES.map((s) => (
            <li key={s.hex} className="border border-line bg-ivory">
              <div className={`h-20 ${s.cls}`} />
              <div className="p-3">
                <p className="text-sm font-semibold text-ink">{s.name}</p>
                <p className="font-mono text-xs text-ink-soft">{s.hex}</p>
              </div>
            </li>
          ))}
          <li className="col-span-2 border border-line bg-ivory sm:col-span-5">
            <div className="bg-gold-metal h-14" />
            <p className="p-3 text-sm font-semibold text-ink">Polished gold gradient (from the logo)</p>
          </li>
        </ul>
      </Block>

      <Block title="Typography">
        <div className="space-y-6">
          <div>
            <p className="text-xs text-ink-soft">Cinzel — headings & navigation</p>
            <p className="tracking-royal font-heading text-4xl font-semibold text-maroon uppercase">Heirlooms fit for royalty</p>
          </div>
          <div>
            <p className="text-xs text-ink-soft">Cinzel — gold shimmer (hero)</p>
            <p className="tracking-royal text-gold-shimmer bg-maroon px-4 py-3 font-heading text-4xl font-semibold uppercase">
              The Bridal Trousseau
            </p>
          </div>
          <div>
            <p className="text-xs text-ink-soft">Cormorant Garamond — display & product names</p>
            <p className="font-display text-3xl text-kumkum italic">Padmavati Temple Jhumka</p>
          </div>
          <div>
            <p className="text-xs text-ink-soft">Mulish — body text</p>
            <p className="max-w-2xl text-ink-soft">
              Kundan and polki masterpieces, hand-set by our karigars in the tradition of the royal courts. Every piece is
              BIS hallmarked and priced live at today&apos;s gold rate.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-ink-soft">Gujarati — Noto Serif Gujarati</p>
              <p className="font-display text-2xl text-maroon">રાજવીઓને શોભે એવો વારસો</p>
            </div>
            <div>
              <p className="text-xs text-ink-soft">Hindi — Tiro Devanagari Hindi</p>
              <p className="font-display text-2xl text-maroon">राजसी शान की विरासत</p>
            </div>
          </div>
        </div>
      </Block>

      <Block title="Royal ornaments">
        <div className="grid items-center gap-10 sm:grid-cols-3">
          <div className="space-y-6">
            <OrnamentDivider />
            <div className="bg-maroon py-4">
              <OrnamentDivider tone="light" />
            </div>
            <div className="bg-temple h-4" />
            <div className="flex items-center justify-center gap-6 text-gold">
              <Paisley />
              <Lotus className="h-8" />
              <CornerFlourish />
            </div>
          </div>
          <div className="relative mx-auto aspect-square w-56">
            <Mandala spin className="absolute inset-0" />
          </div>
          <div className="space-y-4">
            <div className="bg-jaali h-24 border border-line bg-sandal/50" />
            <div className="bg-jaali-dark h-24 bg-maroon" />
          </div>
        </div>
        <PalaceSkyline className="mt-10" />
      </Block>

      <Block title="Jharokha arch frames">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {["bridal-sets", "earrings", "rings", "maang-tikka"].map((a, i) => (
            <ArchFrame key={a} className="aspect-[4/5]" tone={i % 2 ? "light" : "gold"}>
              <Image src={TAXONOMY_MEDIA[a].image} alt="" fill sizes="25vw" className="object-cover" />
            </ArchFrame>
          ))}
        </div>
      </Block>

      <Block title="Buttons">
        <div className="flex flex-wrap items-center gap-4">
          <Button>Add to Cart</Button>
          <Button variant="maroon">Buy Now</Button>
          <Button variant="outline">View all</Button>
          <span className="bg-maroon p-3">
            <Button variant="outline-light">Book a Visit</Button>
          </span>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </div>
      </Block>

      <Block title="Product cards (hover to see the second image)">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {items.slice(0, 4).map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </Block>

      <Block title="Price breakup (live from the pricing engine)">
        <div className="grid gap-8 lg:grid-cols-2">
          {demo?.breakup && (
            <div className="border border-line bg-ivory-dark p-6">
              <p className="mb-4 font-display text-2xl font-semibold text-maroon">{demo.name}</p>
              <PriceBreakupTable breakup={demo.breakup} />
            </div>
          )}
          <div className="text-sm leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">How prices work</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Gold value = net weight × today&apos;s rate for that purity.</li>
              <li>Making charges can be per gram, a % of gold value, or a fixed amount.</li>
              <li>Stones, hallmark/HUID and other charges are added, then GST (3%, configurable).</li>
              <li>When the admin updates the day&apos;s rate, every product price updates.</li>
              <li>High-value bridal pieces can be set to “Price on request” with WhatsApp enquiry.</li>
            </ul>
          </div>
        </div>
      </Block>
    </div>
  );
}
