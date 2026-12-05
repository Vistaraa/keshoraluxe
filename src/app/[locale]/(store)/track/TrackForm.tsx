"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Search } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { OrderTimeline } from "@/components/shop/OrderTimeline";
import { trackOrder } from "@/lib/shop/lead-actions";
import { cn } from "@/lib/cn";
import { STORE_FIELD } from "@/lib/design-tokens";
import type { TrackingView } from "@/lib/shop/tracking";

const field = cn(STORE_FIELD, "h-12 px-4");

export function TrackForm({ initialNumber }: { initialNumber: string }) {
  const t = useTranslations("Track");
  const tOrder = useTranslations("Order");
  const [number, setNumber] = useState(initialNumber);
  const [phone, setPhone] = useState("");
  const [view, setView] = useState<TrackingView | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [pending, start] = useTransition();

  return (
    <div className="space-y-8">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await trackOrder(number, phone);
            setView(res);
            setNotFound(!res);
          });
        }}
        className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <FormField label={t("number")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={cn(field, "uppercase")}
              value={number}
              onChange={(e) => setNumber(e.target.value.toUpperCase())}
              placeholder="KL261007…"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
            />
          )}
        </FormField>
        <FormField label={t("phone")} required>
          {({ id, invalid, describedBy }) => (
            <input
              id={id}
              className={field}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              aria-invalid={invalid || undefined}
              aria-describedby={describedBy}
              required
            />
          )}
        </FormField>
        <button type="submit" disabled={pending} className={buttonClass("maroon", "lg")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />} {t("submit")}
        </button>
      </form>
      {notFound && (
        <p role="alert" className="border border-kumkum/30 bg-kumkum/5 px-4 py-3 text-sm text-kumkum">
          {t("notFound")}
        </p>
      )}
      {view && (
        <section className="border border-gold/50 bg-ivory-dark p-6">
          <div className="mb-6 flex flex-wrap justify-between gap-2">
            <h2 className="font-heading text-lg font-semibold tracking-wider text-maroon">{view.number}</h2>
            <span className="font-semibold text-kumkum">{tOrder(`status_${view.status}`)}</span>
          </div>
          <OrderTimeline view={view} />
        </section>
      )}
    </div>
  );
}
