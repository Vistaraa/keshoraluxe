"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { sendEnquiry, type EnquiryInput } from "@/lib/shop/lead-actions";
import { cn } from "@/lib/cn";
import { STORE_FIELD } from "@/lib/design-tokens";

const field = STORE_FIELD;
const TYPES = ["CONTACT", "BRIDAL", "CUSTOM_DESIGN", "PRODUCT"] as const;

export function ContactForm({ initialType, productSku }: { initialType: (typeof TYPES)[number]; productSku: string }) {
  const t = useTranslations("Contact");
  const locale = useLocale();
  const [v, setV] = useState({ type: initialType, name: "", phone: "", email: "", message: "", productSku, website: "" });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"name" | "phone" | "email" | "message", string>>>({});
  const [startedAt] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const validateField = (key: "name" | "phone" | "email" | "message", val: string) => {
    const trimmed = val.trim();
    let msg: string | undefined;
    if (key === "name" && trimmed.length < 2) msg = t("err_name");
    if (key === "phone" && trimmed.replace(/\D/g, "").length < 10) msg = t("err_phone");
    if (key === "email" && trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) msg = t("err_email");
    if (key === "message" && trimmed.length < 5) msg = t("err_message");
    setFieldErrors((prev) => ({ ...prev, [key]: msg }));
  };

  if (done)
    return (
      <div className="border border-emerald/40 bg-emerald/5 p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald" strokeWidth={1.4} />
        <p className="mt-4 font-display text-xl text-maroon">{t("done")}</p>
      </div>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const input: EnquiryInput = { ...v, locale, startedAt };
          const res = await sendEnquiry(input);
          if (!res.ok) return setError(t(`err_${res.error}` as Parameters<typeof t>[0]));
          setDone(true);
        });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      {error && (
        <p role="alert" className="border border-kumkum/30 bg-kumkum/5 px-4 py-3 text-sm text-kumkum sm:col-span-2">
          {error}
        </p>
      )}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })} className="absolute -left-[9999px] h-0 w-0 opacity-0" aria-hidden />
      <FormField label={t("type")} className="sm:col-span-2">
        {({ id }) => (
          <select id={id} className={field} value={v.type} onChange={(e) => setV({ ...v, type: e.target.value as (typeof TYPES)[number] })}>
            {TYPES.map((ty) => (
              <option key={ty} value={ty}>
                {t(`type_${ty}`)}
              </option>
            ))}
          </select>
        )}
      </FormField>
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
      <FormField label={t("email")} error={fieldErrors.email} className={cn(v.type !== "PRODUCT" && "sm:col-span-2")}>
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
      {v.type === "PRODUCT" && (
        <FormField label={t("product")}>
          {({ id }) => (
            <input id={id} className={cn(field, "uppercase")} value={v.productSku} onChange={(e) => setV({ ...v, productSku: e.target.value.toUpperCase() })} />
          )}
        </FormField>
      )}
      <FormField label={t("message")} required error={fieldErrors.message} className="sm:col-span-2">
        {({ id, invalid, describedBy }) => (
          <textarea
            id={id}
            className={cn(field, "h-auto py-2")}
            rows={5}
            value={v.message}
            onChange={(e) => setV({ ...v, message: e.target.value })}
            onBlur={(e) => validateField("message", e.target.value)}
            maxLength={2000}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            required
          />
        )}
      </FormField>
      <button type="submit" disabled={pending} className={buttonClass("maroon", "lg", "sm:col-span-2")}>
        {pending && <Loader2 className="size-4 animate-spin" />} {t("submit")}
      </button>
    </form>
  );
}
