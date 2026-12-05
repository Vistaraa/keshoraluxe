import { cn } from "@/lib/cn";
import { Mandala } from "./Mandala";
import { CornerFlourish, Lotus } from "./Ornaments";

/** Darbar-hall panel: double gold hairline with carved corners around a section's content. */
export function DarbarFrame({ children, className, tone = "gold" }: { children: React.ReactNode; className?: string; tone?: "gold" | "light" }) {
  const line = tone === "gold" ? "border-gold/55" : "border-gold-300/45";
  const corner = tone === "gold" ? "text-gold" : "text-gold-300";
  return (
    <div className={cn("relative px-4 py-12 sm:px-10 sm:py-16", className)}>
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 border", line)} />
      <div aria-hidden className={cn("pointer-events-none absolute inset-[7px] border opacity-60", line)} />
      <CornerFlourish className={cn("pointer-events-none absolute -top-px -left-px size-12", corner)} />
      <CornerFlourish className={cn("pointer-events-none absolute -top-px -right-px size-12 rotate-90", corner)} />
      <CornerFlourish className={cn("pointer-events-none absolute -right-px -bottom-px size-12 rotate-180", corner)} />
      <CornerFlourish className={cn("pointer-events-none absolute -bottom-px -left-px size-12 -rotate-90", corner)} />
      <div className="relative">{children}</div>
    </div>
  );
}

/** Wide ornamental divider between major sections: gold rules meeting a mandala medallion. */
export function MandalaBand({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("container-royal flex items-center gap-4 text-gold", className)}>
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/60 to-gold" />
      <Lotus className="h-3 -scale-x-100 opacity-80" />
      <Mandala className="size-14 shrink-0 text-gold" />
      <Lotus className="h-3 opacity-80" />
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/60 to-gold" />
    </div>
  );
}
