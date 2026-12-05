"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { subscribeNewsletter } from "@/lib/shop/lead-actions";
import { STORE_FIELD } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";

export interface NewsletterLabels {
  placeholder: string;
  cta: string;
  success: string;
  invalid: string;
}

export function NewsletterForm({ labels }: { labels: NewsletterLabels }) {
  const tc = useTranslations("Common");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mx-auto mt-6 max-w-md">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = email.trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setStatus({ kind: "error", text: labels.invalid });
            return;
          }
          start(async () => {
            setStatus(null);
            const res = await subscribeNewsletter({ email: trimmed, locale, website, startedAt });
            if (!res.ok) {
              setStatus({ kind: "error", text: res.error === "email" ? labels.invalid : tc("error") });
              return;
            }
            setEmail("");
            setStatus({ kind: "ok", text: labels.success });
          });
        }}
        className="relative flex border border-gold bg-ivory focus-within:ring-2 focus-within:ring-gold/30"
      >
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
          aria-hidden
        />
        <label htmlFor="newsletter-email" className="sr-only">
          {labels.placeholder}
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={labels.placeholder}
          aria-invalid={status?.kind === "error" || undefined}
          aria-describedby={status ? "newsletter-feedback" : undefined}
          className={cn(STORE_FIELD, "border-0 focus-visible:ring-0")}
        />
        <Button type="submit" variant="maroon" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {labels.cta}
        </Button>
      </form>
      {status && (
        <p
          id="newsletter-feedback"
          role={status.kind === "error" ? "alert" : "status"}
          aria-live="polite"
          className={cn(
            "mt-3 flex items-center justify-center gap-1.5 text-sm",
            status.kind === "ok" ? "text-emerald" : "text-kumkum",
          )}
        >
          {status.kind === "ok" && <CheckCircle2 className="size-4 shrink-0" aria-hidden />}
          {status.text}
        </p>
      )}
    </div>
  );
}
