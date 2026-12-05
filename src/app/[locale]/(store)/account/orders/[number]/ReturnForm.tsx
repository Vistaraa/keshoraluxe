"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Loader2, RotateCcw } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { STORE_FIELD } from "@/lib/design-tokens";
import { requestOrderReturn } from "@/lib/shop/lead-actions";
import { cn } from "@/lib/cn";

const REASONS = ["size", "damaged", "different", "changed", "other"] as const;

export function ReturnForm({ number, deadline }: { number: string; deadline: string }) {
  const t = useTranslations("Timeline");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]>("size");
  const [details, setDetails] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  if (msg?.ok) return <p className="border border-emerald/40 bg-emerald/5 px-4 py-3 text-sm text-emerald">{msg.text}</p>;
  return (
    <div className="border border-line p-5">
      <p className="flex items-center gap-2 font-semibold text-maroon">
        <RotateCcw className="size-4" /> {t("returnTitle")}
      </p>
      <p className="mt-1 text-sm text-ink-soft">{t("returnText", { date: deadline })}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className={buttonClass("outline", "sm", "mt-4")}>
          {t("returnSubmit")}
        </button>
      ) : (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await requestOrderReturn(number, reason, details);
              setMsg({ ok: res.ok, text: res.ok ? t("returnSent") : t("returnClosed") });
              if (res.ok) router.refresh();
            });
          }}
        >
          <FormField label={t("returnReason")} required>
            {({ id }) => (
              <select id={id} value={reason} onChange={(e) => setReason(e.target.value as (typeof REASONS)[number])} className={STORE_FIELD}>
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {t(`reason_${r}`)}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label={t("returnDetails")}>
            {({ id }) => (
              <textarea id={id} value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={400} className={cn(STORE_FIELD, "h-auto py-2")} />
            )}
          </FormField>
          {msg && !msg.ok && (
            <p role="alert" className="text-sm text-kumkum">
              {msg.text}
            </p>
          )}
          <button type="submit" disabled={pending} className={buttonClass("maroon", "sm")}>
            {pending && <Loader2 className="size-4 animate-spin" />} {t("returnSubmit")}
          </button>
        </form>
      )}
    </div>
  );
}
