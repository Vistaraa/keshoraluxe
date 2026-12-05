import { cn } from "@/lib/cn";
import { OrnamentDivider } from "./Ornaments";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  tone?: "light" | "dark";
  className?: string;
  as?: "h1" | "h2";
}

export function SectionHeading({ eyebrow, title, subtitle, tone = "light", className, as: H = "h2" }: SectionHeadingProps) {
  const dark = tone === "dark";
  return (
    <div className={cn("mx-auto max-w-2xl text-center", className)}>
      {eyebrow && (
        <p
          className={cn(
            "flex items-center justify-center gap-3 font-display text-lg italic sm:text-xl",
            dark ? "text-gold-200" : "text-kumkum",
          )}
        >
          <span aria-hidden className={cn("h-px w-8 sm:w-12", dark ? "bg-gold-300/60" : "bg-gold/70")} />
          <span aria-hidden className={cn("size-1.5 rotate-45", dark ? "bg-gold-300" : "bg-gold")} />
          {eyebrow}
          <span aria-hidden className={cn("size-1.5 rotate-45", dark ? "bg-gold-300" : "bg-gold")} />
          <span aria-hidden className={cn("h-px w-8 sm:w-12", dark ? "bg-gold-300/60" : "bg-gold/70")} />
        </p>
      )}
      <H
        className={cn(
          "tracking-royal mt-1 font-heading text-2xl font-semibold uppercase sm:text-4xl",
          dark ? "text-gold-metal" : "text-maroon",
        )}
      >
        {title}
      </H>
      <OrnamentDivider className="mt-4" tone={dark ? "light" : "gold"} />
      {subtitle && (
        <p className={cn("mt-4 text-sm leading-relaxed sm:text-base", dark ? "text-ivory/75" : "text-ink-soft")}>
          {subtitle}
        </p>
      )}
    </div>
  );
}
