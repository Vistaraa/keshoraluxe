import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Clock, Gem } from "lucide-react";
import { CornerFlourish, Lotus, OrnamentDivider } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { GoldCalculator } from "@/components/store/GoldCalculator";
import { PageHeader } from "@/components/store/PageHeader";
import { getRateRows } from "@/lib/catalog";
import { db } from "@/lib/db";
import { formatINR, PURITY_LABEL } from "@/lib/pricing";
import { getSiteMedia } from "@/lib/site-media";

type Props = { params: Promise<{ locale: string }> };

export const revalidate = 120;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const [t, media] = await Promise.all([getTranslations({ locale, namespace: "GoldRate" }), getSiteMedia()]);
  return pageMeta({
    locale,
    path: "/gold-rate",
    title: t("title"),
    description: t("subtitle"),
    image: media.goldRateBanner || "/media/videos/hero-craft-poster.webp",
  });
}

export default async function GoldRatePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, format, rows, media, history] = await Promise.all([
    getTranslations("GoldRate"),
    getFormatter(),
    getRateRows(),
    getSiteMedia(),
    db.rateHistory.findMany({
      where: { purity: "K22" },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);
  const latest = rows.reduce<Date | null>((d, r) => (!d || r.updatedAt > d ? r.updatedAt : d), null);

  return (
    <>
      <PageHeader
        eyebrow={t("eyebrow")}
        title={t("title")}
        subtitle={t("subtitle")}
        crumbs={[{ label: t("title") }]}
        banner={media.goldRateBanner || null}
        video={media.goldRateVideo || null}
      >
        {latest && (
          <p className="mt-6 inline-flex items-center gap-2 border border-gold/45 bg-maroon-950/75 px-3.5 py-1.5 font-heading text-[11px] tracking-[0.14em] text-gold-100 uppercase backdrop-blur-sm">
            <Clock className="size-3.5 text-gold-300" aria-hidden />
            {t("updated", { date: format.dateTime(latest, { dateStyle: "medium", timeStyle: "short" }) })}
          </p>
        )}
      </PageHeader>
      <div aria-hidden className="bg-temple h-3 bg-maroon-950/95 opacity-85" />

      <div className="container-royal grid gap-10 py-14 lg:grid-cols-[1.2fr_1fr] lg:py-16">
        <div>
          {/* Mobile Rate Sanctuary Cards */}
          <ul className="grid gap-3.5 sm:hidden">
            {rows.map((r) => (
              <li key={r.purity} className="bg-jaali relative border border-gold/60 bg-ivory-dark/90 p-4 shadow-[var(--shadow-card)]">
                <div aria-hidden className="pointer-events-none absolute inset-[4px] border border-gold/20" />
                <div className="relative flex items-center gap-2 font-display text-lg font-semibold text-maroon">
                  <Gem className="size-4 text-gold-text" strokeWidth={1.6} aria-hidden /> {PURITY_LABEL[r.purity]}
                </div>
                <dl className="relative mt-3 grid grid-cols-2 gap-3 border-t border-gold/30 pt-3 text-sm">
                  <div>
                    <dt className="font-heading text-[10px] tracking-[0.14em] text-gold-text uppercase">{t("perGram")}</dt>
                    <dd className="font-heading text-lg font-semibold text-kumkum tabular-nums">{formatINR(r.rate)}</dd>
                  </div>
                  <div className="text-right">
                    <dt className="font-heading text-[10px] tracking-[0.14em] text-gold-text uppercase">{t("per10")}</dt>
                    <dd className="font-heading text-base font-medium text-maroon tabular-nums">{formatINR(r.rate * 10)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          {/* Desktop Royal Ledger Table */}
          <div className="relative hidden border border-gold/65 bg-ivory-dark/80 p-1.5 shadow-[var(--shadow-float)] sm:block">
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px z-10 size-9 text-gold/80" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px z-10 size-9 rotate-90 text-gold/80" />
            <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px z-10 size-9 rotate-180 text-gold/80" />
            <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px z-10 size-9 -rotate-90 text-gold/80" />
            <table className="w-full border border-gold/35 bg-ivory text-left">
              <thead className="bg-jaali-dark border-b border-gold/45 bg-maroon text-gold-200">
                <tr className="font-heading text-xs tracking-[0.18em] uppercase">
                  <th className="px-6 py-4 font-semibold">{t("purity")}</th>
                  <th className="px-6 py-4 text-right font-semibold">{t("perGram")}</th>
                  <th className="px-6 py-4 text-right font-semibold">{t("per10")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/25">
                {rows.map((r) => (
                  <tr key={r.purity} className="transition-colors even:bg-ivory-dark/80 hover:bg-sandal/40">
                    <td className="flex items-center gap-3 px-6 py-4 font-display text-xl font-semibold text-maroon">
                      <Gem className="size-4 text-gold-text" strokeWidth={1.6} aria-hidden /> {PURITY_LABEL[r.purity]}
                    </td>
                    <td className="px-6 py-4 text-right font-heading text-lg font-semibold text-kumkum tabular-nums">
                      {formatINR(r.rate)}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-ink-soft tabular-nums">
                      {formatINR(r.rate * 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Royal Pricing Charter */}
          <div className="bg-jaali relative mt-10 border border-gold/55 bg-ivory-dark/75 p-6 shadow-[var(--shadow-card)] sm:p-8">
            <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/75" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/75" />
            <h2 className="tracking-royal relative flex items-center gap-2.5 font-heading text-base font-semibold text-maroon uppercase sm:text-lg">
              <Lotus className="h-4 text-gold" /> {t("howTitle")}
            </h2>
            <OrnamentDivider className="mt-3 justify-start" />
            <ol className="relative mt-6 space-y-4">
              {(["how1", "how2", "how3", "how4"] as const).map((k, i) => (
                <li key={k} className="flex gap-4">
                  <span className="grid size-9 shrink-0 place-items-center border border-gold/70 bg-maroon font-heading text-xs font-semibold text-gold-200 tabular-nums shadow-xs">
                    0{i + 1}
                  </span>
                  <span className="pt-1 leading-relaxed text-ink-soft">{t(k)}</span>
                </li>
              ))}
            </ol>
            <div className="relative mt-7">
              <LinkButton href="/shop" variant="maroon">
                {t("shopCta")}
              </LinkButton>
            </div>
          </div>

          {history.length > 0 && (
            <div className="relative mt-10 border border-gold/55 bg-[#fffdf8] p-6 shadow-[var(--shadow-card)] sm:p-7">
              <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/20" />
              <h2 className="tracking-royal relative mb-4 flex items-center gap-2 font-heading text-sm font-semibold text-maroon uppercase">
                <Lotus className="h-3.5 text-gold" /> {t("historyTitle")}
              </h2>
              <ul className="relative divide-y divide-gold/25 text-sm">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-xs text-ink-soft">
                      {t("historyDate")}: {format.dateTime(h.createdAt, { dateStyle: "medium", timeStyle: "short" })}
                    </span>
                    <span className="font-heading font-semibold text-maroon tabular-nums">
                      {formatINR(Number(h.ratePerGram))}/g
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:sticky lg:top-36 lg:self-start">
          <GoldCalculator
            rates={rows.map((r) => ({ purity: r.purity, label: PURITY_LABEL[r.purity], rate: r.rate }))}
            labels={{
              title: t("calcTitle"),
              weight: t("calcWeight"),
              purity: t("calcPurity"),
              result: t("calcResult"),
              note: t("calcNote"),
            }}
          />
        </div>
      </div>
    </>
  );
}
