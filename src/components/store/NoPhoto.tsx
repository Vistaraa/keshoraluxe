import Image from "next/image";
import { cn } from "@/lib/cn";

/** Shown where a piece has no photo yet (drafts, admin): the CK monogram on sandalwood, never stand-in art. */
export function NoPhoto({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn("bg-jaali absolute inset-0 flex flex-col items-center justify-center gap-3 bg-sandal", className)} role={label ? "img" : undefined} aria-label={label}>
      <div className="pointer-events-none absolute inset-3 border border-gold/40" />
      <Image src="/brand/monogram.png" alt="" width={480} height={349} className="w-1/3 max-w-28 opacity-70" />
      {label && <span className="font-display text-sm text-gold-text italic">{label}</span>}
    </div>
  );
}
