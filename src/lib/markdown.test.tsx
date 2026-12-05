import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { findPlaceholders, Markdown, markdownToText, parseMarkdown } from "./markdown";

const html = (src: string) => renderToStaticMarkup(<Markdown source={src} />);

describe("parseMarkdown", () => {
  it("parses headings, paragraphs, lists, quotes and rules", () => {
    const blocks = parseMarkdown("# Title\n\nFirst line\nsecond line\n\n- one\n- two\n\n1. a\n2. b\n\n> quoted\n\n---");
    expect(blocks.map((b) => b.type)).toEqual(["h", "p", "ul", "ol", "quote", "hr"]);
    expect(blocks[1]).toEqual({ type: "p", text: "First line second line" });
    expect(blocks[2]).toEqual({ type: "ul", items: ["one", "two"] });
  });

  it("parses tables", () => {
    const [t] = parseMarkdown("| Size | mm |\n|---|---|\n| 2.4 | 57.2 |\n| 2.6 | 60.3 |");
    expect(t).toEqual({ type: "table", head: ["Size", "mm"], rows: [["2.4", "57.2"], ["2.6", "60.3"]] });
  });
});

describe("Markdown rendering", () => {
  it("renders inline formatting", () => {
    const out = html("**bold** and *italic* and [track](/track)");
    expect(out).toContain("<strong>bold</strong>");
    expect(out).toContain("<em>italic</em>");
    expect(out).toContain('href="/track"');
  });

  it("never outputs raw HTML from content", () => {
    const out = html('<script>alert(1)</script> <img src=x onerror="x">');
    expect(out).not.toContain("<script>");
    expect(out).toContain("&lt;script&gt;");
    expect(out).not.toContain("<img");
  });

  it("keeps internal links in the visitor's language", () => {
    const out = renderToStaticMarkup(<Markdown source="[guide](/size-guide) [home](/) [ext](https://x.com)" locale="gu" />);
    expect(out).toContain('href="/gu/size-guide"');
    expect(out).toContain('href="/gu"');
    expect(out).toContain('href="https://x.com"');
  });

  it("refuses unsafe links", () => {
    const out = html("[click](javascript:alert(1)) [x](//evil.com)");
    expect(out).not.toContain("href=");
  });

  it("opens external links safely", () => {
    expect(html("[BIS](https://www.bis.gov.in)")).toContain('rel="noopener noreferrer"');
  });

  it("highlights placeholders", () => {
    expect(html("Returns within [[number of days]] days")).toContain("<mark");
  });
});

describe("helpers", () => {
  it("finds placeholders", () => {
    expect(findPlaceholders("a [[x]] b [[y z]]")).toEqual(["x", "y z"]);
    expect(findPlaceholders("none")).toEqual([]);
  });

  it("makes plain-text descriptions", () => {
    expect(markdownToText("# Care\n\nKeep **gold** dry. [More](/x)", 100)).toBe("Care Keep gold dry. More");
    expect(markdownToText("word ".repeat(100), 20).length).toBeLessThanOrEqual(20);
  });
});
