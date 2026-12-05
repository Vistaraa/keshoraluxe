import { cn } from "@/lib/cn";

/**
 * Rajput palace silhouette for the top edge of the footer.
 * Built once as an SVG string and used as a CSS background, so its ~230 shapes
 * cost nothing in the page's DOM or layout (it used to be inline SVG).
 * Phones: fixed height, sides cropped (centre palace stays). Larger screens: scales with width.
 */

const CHHATRIS: [number, number][] = [
  [30, 0.5], [150, 0.7], [280, 0.55], [400, 0.8], [540, 0.6], [640, 0.9],
  [900, 0.9], [1000, 0.6], [1140, 0.8], [1265, 0.55], [1380, 0.7], [1520, 0.5],
];

/** A chhatri (domed pavilion) 60 wide × 80 tall, standing on y=120. */
const chhatri = (x: number, s: number, fill: string) =>
  `<g transform="translate(${x} ${120 - 80 * s}) scale(${s})">` +
  `<rect x="29" width="2" height="10"/><circle cx="30" cy="9" r="2.5"/><path d="M10 34Q10 12 30 12T50 34Z"/>` +
  `<rect x="4" y="34" width="52" height="4" rx="1"/><rect x="9" y="38" width="5" height="30"/>` +
  `<rect x="27.5" y="38" width="5" height="30"/><rect x="46" y="38" width="5" height="30"/>` +
  `<path d="M14 46q8-8 13.5 0M32.5 46q8-8 13.5 0" fill="none" stroke="${fill}" stroke-width="1.5"/>` +
  `<rect x="5" y="68" width="50" height="12"/></g>`;

function skylineSvg(fill: string) {
  // Crenellated wall: one path instead of 80 rects.
  const merlons = Array.from({ length: 80 }, (_, i) => `M${i * 20 + 4} 93h10v8h-10z`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 12 1600 108" fill="${fill}">` +
    `<rect y="100" width="1600" height="20"/><path d="${merlons}"/>` +
    CHHATRIS.map(([x, s]) => chhatri(x, s, fill)).join("") +
    `<g transform="translate(732 18) scale(0.85)"><rect x="79" width="2" height="14"/><circle cx="80" cy="14" r="4"/>` +
    `<path d="M30 62Q30 18 80 18T130 62Z"/><rect x="18" y="62" width="124" height="6" rx="2"/><path d="M24 68h112v52H24z"/>` +
    `<path d="M60 120v-26q20-22 40 0v26Z" fill="#FBF6EC" fill-opacity=".12"/></g></svg>`
  );
}

const cache = new Map<string, string>();
function dataUri(fill: string) {
  if (!cache.has(fill)) cache.set(fill, `url("data:image/svg+xml,${encodeURIComponent(skylineSvg(fill))}")`);
  return cache.get(fill)!;
}

export function PalaceSkyline({ className, color = "#5B0E1A" }: { className?: string; color?: string }) {
  return (
    <div
      aria-hidden
      className={cn("h-14 w-full bg-cover bg-bottom bg-no-repeat sm:aspect-[1600/108] sm:h-auto", className)}
      style={{ backgroundImage: dataUri(color) }}
    />
  );
}
