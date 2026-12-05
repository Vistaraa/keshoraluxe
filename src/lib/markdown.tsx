/**
 * Minimal, safe Markdown for admin-edited content.
 * Supports: # ## ### headings, paragraphs, - / 1. lists, > quotes, | tables |, ---,
 * **bold**, *italic*, [links](https://…), and [[placeholders]] (highlighted, block publishing).
 * Output is React elements only — never raw HTML — so content can't inject markup or scripts.
 */
import type { ReactNode } from "react";

export type Block =
  | { type: "h"; level: 1 | 2 | 3; text: string }
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "hr" };

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

export function parseMarkdown(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) {
      i++;
      continue;
    }
    const h = t.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      blocks.push({ type: "h", level: h[1].length as 1 | 2 | 3, text: h[2] });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(t)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }
    if (/^[-*]\s+/.test(t) || /^\d+[.)]\s+/.test(t)) {
      const ordered = /^\d+[.)]\s+/.test(t);
      const items: string[] = [];
      while (i < lines.length && (ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/).test(lines[i])) {
        items.push(lines[i].trim().replace(ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: ordered ? "ol" : "ul", items });
      continue;
    }
    if (t.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) quote.push(lines[i++].trim().replace(/^>\s?/, ""));
      blocks.push({ type: "quote", text: quote.join(" ") });
      continue;
    }
    if (t.startsWith("|") && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) {
      const head = cells(t);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      blocks.push({ type: "table", head, rows });
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,3}\s|[-*]\s|\d+[.)]\s|>|\||-{3,}$)/.test(lines[i].trim())) para.push(lines[i++].trim());
    if (para.length === 0) para.push(lines[i++].trim()); // unrecognised single line
    blocks.push({ type: "p", text: para.join(" ") });
  }
  return blocks;
}

/** `[[…]]` markers left in a draft — publishing is refused while any remain. */
export function findPlaceholders(src: string): string[] {
  return [...src.matchAll(/\[\[([^\]]+)\]\]/g)].map((m) => m[1]);
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i;

/** Internal links keep the visitor's language: "/size-guide" → "/gu/size-guide". */
function localHref(href: string, locale?: string) {
  if (!locale || locale === "en" || !href.startsWith("/") || /^\/(gu|hi)(\/|$)/.test(href)) return href;
  return `/${locale}${href === "/" ? "" : href}`;
}

/** Inline formatting → React nodes. */
export function inline(text: string, keyBase = "i", locale?: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\[\[[^\]]+\]\])|\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${k++}`;
    if (m[1]) out.push(<mark key={key} className="rounded bg-gold-200 px-1 text-maroon-900">{m[1].slice(2, -2)}</mark>);
    else if (m[2]) out.push(<strong key={key}>{inline(m[2], key, locale)}</strong>);
    else if (m[3]) out.push(<em key={key}>{inline(m[3], key, locale)}</em>);
    else if (m[4] && SAFE_HREF.test(m[5])) {
      const external = /^https?:/i.test(m[5]);
      out.push(
        <a key={key} href={localHref(m[5], locale)} {...(external && { target: "_blank", rel: "noopener noreferrer" })} className="text-kumkum underline underline-offset-4 hover:text-maroon">
          {m[4]}
        </a>,
      );
    } else out.push(m[0]); // unsafe link: show as text
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source, className, locale }: { source: string; className?: string; locale?: string }) {
  const blocks = parseMarkdown(source);
  const inl = (text: string, key: string) => inline(text, key, locale);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const k = `b${i}`;
        switch (b.type) {
          case "h":
            if (b.level === 1) return <h2 key={k} className="tracking-royal mt-10 mb-4 font-heading text-2xl font-semibold text-maroon uppercase first:mt-0">{inl(b.text, k)}</h2>;
            if (b.level === 2) return <h3 key={k} className="mt-8 mb-3 font-display text-2xl font-semibold text-maroon first:mt-0">{inl(b.text, k)}</h3>;
            return <h4 key={k} className="mt-6 mb-2 font-semibold text-maroon">{inl(b.text, k)}</h4>;
          case "p":
            return <p key={k} className="my-4 leading-relaxed text-ink-soft">{inl(b.text, k)}</p>;
          case "ul":
          case "ol": {
            const List = b.type === "ul" ? "ul" : "ol";
            return (
              <List key={k} className={`my-4 space-y-2 pl-6 text-ink-soft ${b.type === "ul" ? "list-disc marker:text-gold" : "list-decimal marker:text-gold-text"}`}>
                {b.items.map((it, j) => (
                  <li key={j} className="leading-relaxed">{inl(it, `${k}-${j}`)}</li>
                ))}
              </List>
            );
          }
          case "quote":
            return <blockquote key={k} className="my-6 border-l-2 border-gold pl-4 font-display text-xl text-maroon italic">{inl(b.text, k)}</blockquote>;
          case "table":
            return (
              <div key={k} className="my-6 overflow-x-auto">
                <table className="w-full border border-line text-sm">
                  <thead className="bg-maroon text-gold-100">
                    <tr>
                      {b.head.map((c, j) => (
                        <th key={j} className="px-4 py-2.5 text-left font-semibold">{inl(c, `${k}-h${j}`)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {b.rows.map((r, j) => (
                      <tr key={j} className="even:bg-ivory-dark">
                        {r.map((c, x) => (
                          <td key={x} className="px-4 py-2.5 text-ink-soft tabular-nums">{inl(c, `${k}-${j}-${x}`)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "hr":
            return <hr key={k} className="my-8 border-line" />;
        }
      })}
    </div>
  );
}

/** Plain text (for meta descriptions and excerpts). */
export function markdownToText(src: string, max = 160) {
  const text = parseMarkdown(src)
    .map((b) => (b.type === "p" || b.type === "quote" || b.type === "h" ? b.text : b.type === "ul" || b.type === "ol" ? b.items.join(" ") : ""))
    .join(" ")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\*\*?([^*]+)\*\*?/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
