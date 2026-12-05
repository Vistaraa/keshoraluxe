"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Copy, Gift, Loader2 } from "lucide-react";
import { CornerFlourish, Lotus } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { issueGiftCard } from "@/lib/shop/actions";
import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";

const AMOUNTS = [5000, 11000, 21000, 51000, 101000];
const OCCASIONS = ["Wedding Shagun", "Engagement", "Anniversary", "Birthday", "Dhanteras / Festive"];

export function GiftCardForm() {
  const [amount, setAmount] = useState(11000);
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<{ code: string; value: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await issueGiftCard({
        amount,
        occasion,
        recipientName,
        recipientPhone,
        recipientEmail,
        senderName,
        message,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setIssued({ code: res.code, value: res.value });
    });
  };

  if (issued) {
    return (
      <div className="bg-jaali relative border border-gold/65 bg-ivory-dark/90 p-7 text-center shadow-[var(--shadow-float)] sm:p-10">
        <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold" />
        <CheckCircle2 className="mx-auto size-12 text-emerald" />
        <p className="mt-4 font-heading text-xs tracking-[0.18em] text-gold-text uppercase">Royal Shagun E-Gift Card Ready</p>
        <h2 className="mt-1 font-display text-3xl font-semibold text-maroon">{formatINR(issued.value)}</h2>
        <div className="mx-auto mt-5 flex max-w-sm items-center justify-between border border-gold bg-maroon px-4 py-3 text-gold-100">
          <span className="font-mono text-base font-bold tracking-wider">{issued.code}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(issued.code).catch(() => {});
              setCopied(true);
            }}
            className="inline-flex items-center gap-1 text-xs text-gold-200 hover:text-white"
          >
            <Copy className="size-3.5" /> {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mx-auto mt-4 max-w-md text-sm text-ink-soft">
          Share this voucher code with {recipientName}. It can be applied directly in the Cart & Checkout order summary.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-jaali relative space-y-6 border border-gold/60 bg-ivory-dark/85 p-6 shadow-[var(--shadow-float)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />

      <div className="relative space-y-3">
        <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.16em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> Choose Shagun Amount
        </p>
        <div className="flex flex-wrap gap-2">
          {AMOUNTS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAmount(val)}
              className={cn(
                "min-h-10 border px-4 py-2 font-heading text-xs font-semibold tabular-nums transition",
                amount === val ? "border-gold bg-maroon text-gold-100" : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/60",
                FOCUS_RING,
              )}
            >
              {formatINR(val)}
            </button>
          ))}
        </div>
      </div>

      <div className="relative space-y-2 border-t border-gold/30 pt-5">
        <span className="font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">Occasion</span>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setOccasion(o)}
              className={cn(
                "min-h-9 border px-3 py-1 text-xs transition",
                occasion === o ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory text-ink hover:border-gold",
                FOCUS_RING,
              )}
            >
              {o}
            </button>
          ))}
        </div>
      </div>

      <div className="relative grid gap-4 border-t border-gold/30 pt-5 sm:grid-cols-2">
        <FormField label="Recipient name" required>
          {(fp) => <input id={fp.id} required type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className={STORE_FIELD} />}
        </FormField>
        <FormField label="Your name (sender)" required>
          {(fp) => <input id={fp.id} required type="text" value={senderName} onChange={(e) => setSenderName(e.target.value)} className={STORE_FIELD} />}
        </FormField>
        <FormField label="Recipient mobile (optional)">
          {(fp) => <input id={fp.id} type="tel" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} className={STORE_FIELD} />}
        </FormField>
        <FormField label="Recipient email (optional)">
          {(fp) => <input id={fp.id} type="email" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} className={STORE_FIELD} />}
        </FormField>
      </div>

      <FormField label="Personal blessing / shagun note (optional)">
        {(fp) => (
          <textarea
            id={fp.id}
            rows={2}
            maxLength={250}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className={cn(STORE_FIELD, "h-auto py-2")}
          />
        )}
      </FormField>

      {error && (
        <p role="alert" className="relative border border-kumkum/40 bg-kumkum/10 px-4 py-2.5 text-sm text-kumkum">
          {error}
        </p>
      )}

      <div className="relative">
        <button type="submit" disabled={pending} className={buttonClass("maroon", "lg", "w-full sm:w-auto")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Gift className="size-4" />}
          Create {formatINR(amount)} Gift Card
        </button>
      </div>
    </form>
  );
}
