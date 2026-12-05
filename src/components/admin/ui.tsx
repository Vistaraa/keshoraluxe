import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { CornerFlourish, Lotus } from "@/components/royal";
import { cn } from "@/lib/cn";
import { ADMIN_BUTTON_TOKENS, ADMIN_CARD, ADMIN_FIELD, STATUS_BADGE } from "@/lib/design-tokens";

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
        <div>
          <p className="mb-1 flex items-center gap-2 font-heading text-[10px] tracking-[0.22em] text-gold-text uppercase">
            <Lotus className="h-3 shrink-0 text-gold" />
            <span>Rajshahi Prabandh</span>
          </p>
          <h1 className="font-heading text-2xl font-semibold tracking-[0.12em] text-maroon uppercase sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 font-display text-base text-ink-soft italic sm:text-lg">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
      <div aria-hidden className="h-px bg-[image:var(--gradient-gold-hairline)]" />
    </div>
  );
}

export function Card({ title, children, className, actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn(ADMIN_CARD, className)}>
      <div aria-hidden className="pointer-events-none absolute inset-[4px] border border-gold/20" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-6 text-gold/65" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-6 rotate-90 text-gold/65" />
      <div className="relative">
        {(title || actions) && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-gold/30 pb-3">
            {title && (
              <h2 className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.16em] text-maroon uppercase sm:text-sm">
                <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-gold" />
                {title}
              </h2>
            )}
            {actions}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block font-heading text-[11px] font-semibold tracking-[0.12em] text-maroon/85 uppercase">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-soft">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-xs font-medium text-kumkum">{error}</span>}
    </label>
  );
}

export const inputCls = ADMIN_FIELD;

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputCls, props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cn(inputCls, "h-auto py-2 leading-relaxed", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputCls, "cursor-pointer pr-8", props.className)} />;
}

export function Checkbox({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input type="checkbox" {...props} className="size-4 accent-maroon" />
      {label}
    </label>
  );
}

type BtnVariant = keyof typeof ADMIN_BUTTON_TOKENS.variants;

export function btnCls(variant: BtnVariant = "primary", className?: string) {
  return cn(ADMIN_BUTTON_TOKENS.base, ADMIN_BUTTON_TOKENS.variants[variant], className);
}

export function Btn({
  variant = "primary",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return <button type={type} className={btnCls(variant, className)} {...props} />;
}

export function BtnLink({ href, variant = "primary", className, children }: { href: string; variant?: BtnVariant; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={btnCls(variant, className)}>
      {children}
    </Link>
  );
}

export function Notice({ kind = "ok", children }: { kind?: "ok" | "error"; children: React.ReactNode }) {
  const Icon = kind === "ok" ? CheckCircle2 : AlertCircle;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 border px-4 py-3 text-sm shadow-[var(--shadow-card)]",
        kind === "ok" ? "border-emerald/40 bg-emerald/[0.06] text-emerald" : "border-kumkum/40 bg-kumkum/[0.06] text-kumkum",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "green" | "red" | "gold"; children: React.ReactNode }) {
  const tones = {
    neutral: STATUS_BADGE.neutral,
    green: STATUS_BADGE.success,
    red: STATUS_BADGE.danger,
    gold: STATUS_BADGE.gold,
  };
  return (
    <span className={cn("inline-block px-2 py-0.5 font-heading text-[10px] font-semibold tracking-[0.12em] uppercase", tones[tone])}>
      {children}
    </span>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th className={cn("px-4 py-3 text-left font-heading text-[11px] font-semibold tracking-[0.14em] text-maroon/85 uppercase", className)}>
      {children}
    </th>
  );
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

/** Result shape returned by every admin server action. */
export type ActionResult = { ok: true; message?: string; id?: string } | { ok: false; error: string; fields?: Record<string, string> };
