import { cn } from "@/lib/cn";

/**
 * Marks content to fade up when scrolled into view. Plain server HTML — one
 * <RevealObserver/> in the layout animates every [data-reveal] element, so pages
 * don't hydrate a component per section. Content stays visible without JavaScript.
 */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div data-reveal="" style={delay ? ({ "--reveal-delay": `${delay}ms` } as React.CSSProperties) : undefined} className={cn(className)}>
      {children}
    </div>
  );
}
