import { getTranslations } from "next-intl/server";
import { getRateDeltas, getRateRows } from "@/lib/catalog";
import type { RateTable } from "@/lib/pricing";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { RateTickerMarquee } from "./RateTickerMarquee";

export async function RateTicker({ rates }: { rates: RateTable }) {
  const [t, tc, deltas, rows] = await Promise.all([
    getTranslations("Ticker"),
    getTranslations("Common"),
    getRateDeltas(),
    getRateRows(),
  ]);

  const updatedAt = rows.reduce<Date | null>((latest, r) => (!latest || r.updatedAt > latest ? r.updatedAt : latest), null);

  return (
    <div className="bg-maroon-950 text-xs tracking-wide text-gold-100">
      <div className="flex h-9 items-center">
        <RateTickerMarquee
          initialRates={rates}
          initialDeltas={deltas}
          initialUpdatedAt={updatedAt?.toISOString() ?? null}
          labels={{
            todayRate: t("todayRate"),
            gold24: t("gold24"),
            gold22: t("gold22"),
            gold18: t("gold18"),
            silver: t("silver"),
            shipping: t("shipping"),
            hallmark: t("hallmark"),
            exchange: t("exchange"),
            pauseLabel: tc("pauseMotion"),
            playLabel: tc("playMotion"),
          }}
        />
        <div className="shrink-0 border-l border-gold/20 px-2.5 sm:px-4">
          <LanguageSwitcher label={t("language")} />
        </div>
      </div>
    </div>
  );
}
