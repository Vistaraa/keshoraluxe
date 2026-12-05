import { cn } from "@/lib/cn";

const PETALS = Array.from({ length: 16 }, (_, i) => i * 22.5);
const OUTER = Array.from({ length: 32 }, (_, i) => i * 11.25);

const MANDALA_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" fill="none" stroke="#000">` +
  `<circle cx="100" cy="100" r="96" stroke-width=".6"/>` +
  `<circle cx="100" cy="100" r="90" stroke-width=".4" stroke-dasharray="1 3"/>` +
  OUTER.map((a) => `<path d="M100 10c3 6 3 12 0 18-3-6-3-12 0-18Z" stroke-width=".5" transform="rotate(${a} 100 100)"/>`).join("") +
  `<circle cx="100" cy="100" r="70" stroke-width=".6"/>` +
  PETALS.map((a) => `<path d="M100 32c10 12 10 28 0 40-10-12-10-28 0-40Z" stroke-width=".7" transform="rotate(${a} 100 100)"/>`).join("") +
  `<circle cx="100" cy="100" r="26" stroke-width=".7"/>` +
  PETALS.map((a) => `<circle cx="100" cy="80" r="3" stroke-width=".5" transform="rotate(${a} 100 100)"/>`).join("") +
  `<circle cx="100" cy="100" r="8" fill="#000" fill-opacity=".25" stroke-width=".6"/>` +
  `</svg>`;

const MANDALA_MASK = `url("data:image/svg+xml,${encodeURIComponent(MANDALA_SVG)}")`;

/** Line-art mandala rendered as a single CSS-masked element so 68 SVG shapes cost zero DOM overhead; slowly rotates when `spin` is set. */
export function Mandala({ className, spin = false }: { className?: string; spin?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("inline-block text-gold", spin && "animate-spin-slow", className)}
      style={{
        backgroundColor: "currentColor",
        maskImage: MANDALA_MASK,
        WebkitMaskImage: MANDALA_MASK,
        maskSize: "contain",
        WebkitMaskSize: "contain",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskPosition: "center",
      }}
    />
  );
}
