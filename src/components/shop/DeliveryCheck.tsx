"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2, MapPin, XCircle } from "lucide-react";
import { checkDelivery } from "@/lib/shop/lead-actions";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function DeliveryCheck() {
  const t = useTranslations("Delivery");
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<Awaited<ReturnType<typeof checkDelivery>> | null>(null);
  const [checked, setChecked] = useState("");
  const [pending, start] = useTransition();

  return (
    <div className="mt-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setChecked(pin);
            setResult(await checkDelivery(pin));
          });
        }}
        className="flex max-w-sm border border-line bg-ivory transition focus-within:border-gold-600 focus-within:ring-2 focus-within:ring-gold/30"
      >
        <label className="flex flex-1 items-center gap-2 px-3">
          <MapPin className="size-4 text-gold-text" aria-hidden />
          <span className="sr-only">{t("title")}</span>
          <input
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder={t("placeholder")}
            className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-soft/75 sm:text-sm"
            aria-label={t("placeholder")}
          />
        </label>
        <button
          type="submit"
          disabled={pending || pin.length !== 6}
          className={cn(
            "min-h-11 px-4 font-heading text-xs tracking-[0.15em] text-maroon uppercase transition hover:text-kumkum disabled:opacity-40",
            FOCUS_RING,
          )}
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("check")}
        </button>
      </form>
      {result && (
        <div className="mt-2 text-sm" aria-live="polite">
          {!result.ok ? (
            <p className="text-kumkum">{t("invalid")}</p>
          ) : result.available ? (
            <p className="flex gap-2 text-emerald">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>
                {result.days ? t("available", { pincode: checked, days: result.days }) : t("availableNoDays", { pincode: checked })}
                <span className="block text-ink-soft">{result.cod ? t("cod") : t("noCod")}</span>
              </span>
            </p>
          ) : (
            <p className="flex gap-2 text-kumkum">
              <XCircle className="mt-0.5 size-4 shrink-0" /> {t("unavailable", { pincode: checked })}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
