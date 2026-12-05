import { cn } from "@/lib/cn";

/** Same ogee arch as the `.mask-arch` utility, in a 100×100 box. */
export const ARCH_PATH =
  "M0 100V34C0 21 15 14 30 9.5 40 6.5 46 3.5 50 0c4 3.5 10 6.5 20 9.5C85 14 100 21 100 34v66z";

interface ArchFrameProps {
  children: React.ReactNode;
  className?: string;
  /** Double gold outline (outer + inset), like a carved jharokha. */
  outline?: boolean;
  tone?: "gold" | "light";
}

/** Jharokha-arch shaped frame. Give it an aspect ratio via className (e.g. `aspect-[4/5]`). */
export function ArchFrame({ children, className, outline = true, tone = "gold" }: ArchFrameProps) {
  const stroke = tone === "gold" ? "#C9A24A" : "#E6C36A";
  return (
    <div className={cn("relative", className)}>
      <div className="mask-arch absolute inset-0 overflow-hidden">{children}</div>
      {outline && (
        <>
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d={ARCH_PATH}
              pathLength={100}
              fill="none"
              stroke={stroke}
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              className="arch-stroke-outer"
            />
          </svg>
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-[7px] h-[calc(100%-14px)] w-[calc(100%-14px)] overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d={ARCH_PATH}
              fill="none"
              stroke={stroke}
              strokeOpacity="0.7"
              strokeWidth="0.75"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </>
      )}
    </div>
  );
}
