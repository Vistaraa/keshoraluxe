"use client";

import { useEffect, useState, useTransition } from "react";
import { m } from "framer-motion";
import { useLocale, useTranslations } from "next-intl";
import { CalendarCheck, Crown, Loader2, Store, Video } from "lucide-react";
import { CornerFlourish, Lotus, Mandala, OrnamentDivider } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { cn } from "@/lib/cn";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";

const field = STORE_FIELD;
const INTERESTS = ["bridal", "necklace", "earrings", "bangles", "rings", "custom", "other"] as const;

async function fetchSlots(date: string, mode: "STORE" | "VIDEO"): Promise<string[]> {
  try {
    const res = await fetch(`/api/appointments/slots?date=${encodeURIComponent(date)}&mode=${mode}`, { cache: "no-store" });
    if (!res.ok) return [];
    const data = (await res.json()) as { slots?: string[] };
    return Array.isArray(data.slots) ? data.slots : [];
  } catch {
    return [];
  }
}

export function AppointmentForm({ dates, initialMode, productSku, interest }: { dates: string[]; initialMode: "STORE" | "VIDEO"; productSku: string; interest: string }) {
  const t = useTranslations("Appointment");
  const locale = useLocale();
  const [mode, setMode] = useState(initialMode);
  const [date, setDate] = useState(dates[0] ?? "");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [slot, setSlot] = useState("");
  const [v, setV] = useState({ name: "", phone: "", email: "", interest: INTERESTS.includes(interest as never) ? interest : "", notes: "", website: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "phone" | "email", string>>>({});
  const [startedAt] = useState(() => Date.now());

  const validateField = (key: "name" | "phone" | "email", val: string) => {
    const trimmed = val.trim();
    let msg: string | undefined;
    if (key === "name" && trimmed.length < 2) msg = t("err_name");
    if (key === "phone" && trimmed.replace(/\D/g, "").length < 10) msg = t("err_phone");
    if (key === "email" && trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) msg = t("err_email");
    setFieldErrors((prev) => ({ ...prev, [key]: msg }));
  };
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ dateText: string; time: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!date) return;
    let alive = true;
    setSlots(null);
    setSlot("");
    fetchSlots(date, mode).then((s) => alive && setSlots(s));
    return () => {
      alive = false;
    };
  }, [date, mode]);

  const dayLabel = (d: string) => {
    const dt = new Date(`${d}T00:00:00+05:30`);
    const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${locale}-IN`, { ...o, timeZone: "Asia/Kolkata" }).format(dt);
    return { wd: f({ weekday: "short" }), day: f({ day: "numeric" }), mon: f({ month: "short" }) };
  };

  if (done)
    return (
      <m.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="bg-jaali-dark relative overflow-hidden border border-gold/70 bg-maroon p-8 text-center text-ivory shadow-[var(--shadow-float)] sm:p-10"
      >
        <Mandala spin className="pointer-events-none absolute -top-20 -right-20 size-64 text-gold/15" />
        <Mandala spin className="pointer-events-none absolute -bottom-20 -left-20 size-64 text-gold/15" />
        <span aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
        <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-10 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-10 rotate-90 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-10 rotate-180 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-10 -rotate-90 text-gold" />
        <m.div
          initial={{ scale: 0.5, rotate: -18 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 20, delay: 0.1 }}
          className="relative mx-auto w-fit"
        >
          <CalendarCheck className="mx-auto size-11 text-gold-300" strokeWidth={1.4} />
        </m.div>
        <p className="text-gold-metal tracking-royal relative mt-4 font-heading text-xs font-semibold uppercase">
          {t("royalPassTitle")}
        </p>
        <OrnamentDivider tone="light" className="relative my-4" />
        <p className="relative mx-auto max-w-lg font-display text-2xl leading-relaxed text-ivory sm:text-3xl">
          {t("done", { name: v.name.split(" ")[0], date: done.dateText, time: done.time })}
        </p>
        <button type="button" onClick={() => location.reload()} className={buttonClass("outline-light", "md", "relative mt-7")}>
          {t("another")}
        </button>
      </m.div>
    );

  return (
    <div className="bg-jaali relative border border-gold/65 bg-ivory-dark/85 p-5 shadow-[var(--shadow-float)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-10 text-gold" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-10 rotate-90 text-gold" />
      <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-10 rotate-180 text-gold" />
      <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-10 -rotate-90 text-gold" />

      <div className="relative mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-gold/45 pb-4">
        <p className="tracking-royal flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase sm:text-sm">
          <Lotus className="h-4 shrink-0 text-gold" />
          {t("royalPassTitle")}
        </p>
        {productSku && (
          <span className="inline-flex items-center gap-1.5 border border-gold/60 bg-maroon px-3 py-1 font-heading text-[10px] tracking-[0.14em] text-gold-100 uppercase">
            <Crown className="size-3 text-gold-300" aria-hidden />
            {t("product", { sku: productSku })}
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!slot) return setError(t("err_time"));
          start(async () => {
            setError(null);
            try {
              const r = await fetch("/api/appointments/slots", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mode, date, slot, ...v, productSku, locale, startedAt }),
              });
              const res = (await r.json()) as
                | { ok: true; dateText: string; time: string }
                | { ok: false; error: string };
              if (!res.ok) {
                setError(t(`err_${res.error}` as Parameters<typeof t>[0]));
                if (res.error === "taken") fetchSlots(date, mode).then(setSlots);
                return;
              }
              setDone({ dateText: res.dateText, time: res.time });
            } catch {
              setError(t("err_spam"));
            }
          });
        }}
        className="relative space-y-7"
      >
        {error && (
          <p role="alert" className="border border-kumkum/45 bg-kumkum/10 px-4 py-3 text-sm font-medium text-kumkum">
            {error}
          </p>
        )}
        {/* honeypot: hidden from people, bots fill it */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />

        <fieldset className="min-w-0">
          <legend className="tracking-royal mb-3 flex items-center gap-2 font-heading text-xs font-semibold text-kumkum uppercase">
            <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
            {t("mode")}
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                ["STORE", Store, t("store")],
                ["VIDEO", Video, t("video")],
              ] as const
            ).map(([m, Icon, label]) => {
              const active = mode === m;
              return (
                <label
                  key={m}
                  className={cn(
                    "flex min-h-12 cursor-pointer items-center gap-3 border p-4 transition",
                    active
                      ? "border-gold bg-maroon text-gold-100 shadow-[var(--shadow-card)]"
                      : "border-gold/45 bg-ivory/90 text-maroon hover:border-gold hover:bg-sandal/40",
                  )}
                >
                  <input type="radio" name="mode" checked={active} onChange={() => setMode(m)} className="accent-gold-300" />
                  <Icon className={cn("size-5", active ? "text-gold-300" : "text-gold-text")} strokeWidth={1.6} aria-hidden />
                  <span className="font-heading text-xs font-semibold tracking-[0.12em] uppercase">{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="tracking-royal mb-3 flex items-center gap-2 font-heading text-xs font-semibold text-kumkum uppercase">
            <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
            {t("date")}
          </legend>
          <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {dates.map((d) => {
              const l = dayLabel(d);
              const active = date === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDate(d)}
                  aria-pressed={active}
                  className={cn(
                    "flex min-h-[4.5rem] w-[4.25rem] shrink-0 flex-col items-center justify-center border py-2 transition",
                    active
                      ? "border-gold bg-maroon text-gold-100 shadow-[var(--shadow-gold-glow)]"
                      : "border-gold/45 bg-ivory/95 text-maroon hover:border-gold hover:bg-sandal/45",
                    FOCUS_RING,
                  )}
                >
                  <span className={cn("text-[10px] tracking-widest uppercase", active ? "text-gold-300" : "text-ink-soft")}>{l.wd}</span>
                  <span className="font-heading text-xl font-semibold tabular-nums">{l.day}</span>
                  <span className={cn("text-[11px]", active ? "text-gold-200" : "text-ink-soft")}>{l.mon}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="min-w-0">
          <legend className="tracking-royal mb-3 flex items-center gap-2 font-heading text-xs font-semibold text-kumkum uppercase">
            <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
            {t("time")}
          </legend>
          {slots === null ? (
            <Loader2 className="size-5 animate-spin text-gold" />
          ) : slots.length === 0 ? (
            <p className="text-sm text-ink-soft">{t("noSlots")}</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => {
                const active = slot === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSlot(s)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex min-h-11 min-w-24 items-center justify-center gap-1.5 border px-4 py-2 font-heading text-xs tracking-wider tabular-nums transition",
                      active
                        ? "border-gold bg-maroon text-gold-100 shadow-xs"
                        : "border-gold/45 bg-ivory/95 text-maroon hover:border-gold hover:bg-sandal/45",
                      FOCUS_RING,
                    )}
                  >
                    {active && <span aria-hidden className="size-1 rotate-45 bg-gold-300" />}
                    {s}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>

        <OrnamentDivider className="pt-1" />

        <div className="space-y-4">
          <p className="tracking-royal flex items-center gap-2 font-heading text-xs font-semibold text-kumkum uppercase">
            <span aria-hidden className="size-1.5 rotate-45 bg-gold" />
            {t("patronDetailsTitle")}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label={t("name")} required error={fieldErrors.name}>
              {({ id, invalid, describedBy }) => (
                <input
                  id={id}
                  className={field}
                  value={v.name}
                  onChange={(e) => setV({ ...v, name: e.target.value })}
                  onBlur={(e) => validateField("name", e.target.value)}
                  autoComplete="name"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  required
                />
              )}
            </FormField>
            <FormField label={t("phone")} required error={fieldErrors.phone}>
              {({ id, invalid, describedBy }) => (
                <input
                  id={id}
                  className={field}
                  value={v.phone}
                  onChange={(e) => setV({ ...v, phone: e.target.value })}
                  onBlur={(e) => validateField("phone", e.target.value)}
                  inputMode="tel"
                  autoComplete="tel-national"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  required
                />
              )}
            </FormField>
            <FormField label={t("email")} error={fieldErrors.email}>
              {({ id, invalid, describedBy }) => (
                <input
                  id={id}
                  className={field}
                  type="email"
                  value={v.email}
                  onChange={(e) => setV({ ...v, email: e.target.value })}
                  onBlur={(e) => validateField("email", e.target.value)}
                  autoComplete="email"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                />
              )}
            </FormField>
            <FormField label={t("interest")}>
              {({ id }) => (
                <select id={id} className={field} value={v.interest} onChange={(e) => setV({ ...v, interest: e.target.value })}>
                  <option value="">—</option>
                  {INTERESTS.map((i) => (
                    <option key={i} value={i}>
                      {t(`interest_${i}`)}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField label={productSku ? `${t("notes")} · ${t("product", { sku: productSku })}` : t("notes")} className="sm:col-span-2">
              {({ id }) => (
                <textarea id={id} className={cn(field, "h-auto py-2")} rows={3} value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} maxLength={500} />
              )}
            </FormField>
          </div>
        </div>

        <button type="submit" disabled={pending || !slot} className={buttonClass("gold", "lg", "w-full")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {t("submit")}
        </button>
      </form>
    </div>
  );
}
