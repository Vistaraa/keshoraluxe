"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";
import { requestLoginCode, verifyLoginCode } from "@/lib/shop/actions";
import { readWishlist } from "@/components/shop/events";
import { cn } from "@/lib/cn";

const inputCls = cn(STORE_FIELD, "h-12 px-4 text-lg tracking-wide");

export function LoginFlow({ next }: { next: string }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [testCode, setTestCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const send = () =>
    start(async () => {
      setError(null);
      const res = await requestLoginCode(phone);
      if (!res.ok) {
        setError(t(`err_${res.error}`, { seconds: "wait" in res ? (res.wait ?? 30) : 30 }));
        if ("wait" in res && res.wait) setCooldown(res.wait);
        return;
      }
      setTestCode(res.testCode ?? null);
      setStep("code");
      setCooldown(30);
      setTimeout(() => codeRef.current?.focus(), 50);
    });

  const verify = () =>
    start(async () => {
      setError(null);
      const res = await verifyLoginCode(phone, code, locale);
      if (!res.ok) {
        setError(t(`err_${res.error}`));
        if (res.error === "tooManyAttempts" || res.error === "expired") setCode("");
        return;
      }
      const localSlugs = readWishlist();
      if (localSlugs.length > 0) {
        await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "sync", syncSlugs: localSlugs }),
        }).catch(() => {});
      }
      router.replace(next);
      router.refresh();
    });

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="border border-kumkum/30 bg-kumkum/5 px-4 py-3 text-sm text-kumkum">
          {error}
        </p>
      )}

      {step === "phone" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="space-y-4"
        >
          <FormField label={t("phone")} required>
            {({ id, invalid, describedBy }) => (
              <div className="flex">
                <span className="grid h-12 place-items-center border border-r-0 border-line bg-sandal px-3 text-ink-soft">+91</span>
                <input
                  id={id}
                  className={inputCls}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={14}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98765 43210"
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  required
                />
              </div>
            )}
          </FormField>
          <button type="submit" disabled={pending || cooldown > 0} className={buttonClass("maroon", "lg", "w-full")}>
            {pending && <Loader2 className="size-4 animate-spin" />}
            {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("sendCode")}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
          className="space-y-4"
        >
          <p className="text-sm text-ink-soft">{t("codeSent", { phone: `+91 ${phone.replace(/\D/g, "").slice(-10)}` })}</p>
          {testCode && (
            <p className="border border-gold bg-gold-50 px-4 py-3 text-sm font-semibold text-gold-800">{t("testMode", { code: testCode })}</p>
          )}
          <FormField label={t("code")} required>
            {({ id, invalid, describedBy }) => (
              <input
                id={id}
                ref={codeRef}
                className={cn(inputCls, "text-center font-heading text-2xl tracking-[0.5em]")}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                required
              />
            )}
          </FormField>
          <button type="submit" disabled={pending || code.length !== 6} className={buttonClass("maroon", "lg", "w-full")}>
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {t("verify")}
          </button>
          <div className="flex justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setCode("");
                setError(null);
              }}
              className={cn("min-h-11 px-1 text-maroon underline-offset-4 hover:underline", FOCUS_RING)}
            >
              {t("change")}
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || pending}
              onClick={send}
              className={cn("min-h-11 px-1 text-maroon underline-offset-4 hover:underline disabled:text-ink-soft disabled:no-underline", FOCUS_RING)}
            >
              {cooldown > 0 ? t("resendIn", { seconds: cooldown }) : t("resend")}
            </button>
          </div>
        </form>
      )}
      <p className="text-center text-xs text-ink-soft">{t("privacy")}</p>
    </div>
  );
}
