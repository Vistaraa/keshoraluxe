import { cn } from "@/lib/cn";

/** Five-petal lotus used at the centre of dividers. */
export function Lotus({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 28" className={cn("h-5 w-auto", className)} fill="currentColor">
      <path d="M24 1c4 5 5 13 0 22-5-9-4-17 0-22Z" />
      <path d="M24 23c-4-7-10-11-15-12 1 6 7 11 15 12Z" opacity=".85" />
      <path d="M24 23c4-7 10-11 15-12-1 6-7 11-15 12Z" opacity=".85" />
      <path d="M24 24c-7-2-14-2-20 1 6 2 13 2 20-1Z" opacity=".7" />
      <path d="M24 24c7-2 14-2 20 1-6 2-13 2-20-1Z" opacity=".7" />
      <rect x="10" y="26" width="28" height="1.4" rx=".7" />
    </svg>
  );
}

/** Gold rule — diamond — lotus — diamond — rule, echoing the "— LUXE —" lock-up. */
export function OrnamentDivider({ className, tone = "gold" }: { className?: string; tone?: "gold" | "light" }) {
  const colour = tone === "gold" ? "text-gold" : "text-gold-300";
  return (
    <div aria-hidden className={cn("flex items-center justify-center gap-3", colour, className)}>
      <span className="h-px w-12 bg-gradient-to-r from-transparent to-current sm:w-20" />
      <span className="size-1.5 rotate-45 bg-current" />
      <Lotus />
      <span className="size-1.5 rotate-45 bg-current" />
      <span className="h-px w-12 bg-gradient-to-l from-transparent to-current sm:w-20" />
    </div>
  );
}

/** Small paisley (kairi) motif. */
export function Paisley({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 40 56" className={cn("h-8 w-auto", className)} fill="none" stroke="currentColor">
      <path
        d="M20 54C8 54 2 44 2 34 2 20 14 12 24 10c6-1 10-5 9-9 6 5 6 14 2 22-4 9-6 13-6 18 0 7-4 13-9 13Z"
        strokeWidth="1.4"
      />
      <path d="M18 46c-6 0-9-5-9-11 0-8 7-13 13-14" strokeWidth="1" />
      <circle cx="18" cy="34" r="3" fill="currentColor" />
    </svg>
  );
}

/** Carved corner flourish; rotate for the other corners. */
export function CornerFlourish({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={cn("size-12", className)} fill="none" stroke="currentColor">
      <path d="M2 62V20C2 10 10 2 20 2h42" strokeWidth="1.4" />
      <path d="M8 62V24c0-9 7-16 16-16h38" strokeWidth=".8" />
      <path d="M14 30c0-9 7-16 16-16" strokeWidth=".8" />
      <circle cx="14" cy="14" r="3" fill="currentColor" />
    </svg>
  );
}
