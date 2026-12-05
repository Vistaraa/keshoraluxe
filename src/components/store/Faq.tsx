import { inline } from "@/lib/markdown";
import { FaqAccordion } from "./FaqAccordion";

/** Server wrapper formatting markdown inline links while delegating smooth accordion motion to FaqAccordion. */
export function Faq({ items, locale }: { items: { q: string; a: string }[]; locale?: string }) {
  return (
    <FaqAccordion
      items={items.map(({ q, a }) => ({
        q,
        answer: inline(a, q, locale),
      }))}
    />
  );
}
