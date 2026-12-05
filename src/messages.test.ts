import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import gu from "../messages/gu.json";
import hi from "../messages/hi.json";

type Tree = { [k: string]: string | Tree };

function flatten(t: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(t).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v]] : Object.entries(flatten(v, `${prefix}${k}.`)))),
  );
}

/** {name}, {count, plural, …} → the argument names used. */
const args = (s: string) => new Set([...s.matchAll(/\{\s*([a-zA-Z0-9_]+)\s*[,}]/g)].map((m) => m[1]));

// Values that are legitimately the same in every language.
const SAME_OK = /^[\s\d₹%.,:·–—\-+/()|]*$|^(GST \(\{rate\}%\)|HUID|SKU|WhatsApp|CZ|100%|Live|3|₹0|24K|22K|18K|English|[A-Z0-9 ]{1,6})$/;

const EN = flatten(en as Tree);

describe.each([
  ["gu", flatten(gu as Tree)],
  ["hi", flatten(hi as Tree)],
])("messages/%s.json", (_lang, other) => {
  it("has exactly the same keys as English", () => {
    expect(Object.keys(other).sort()).toEqual(Object.keys(EN).sort());
  });

  it("uses the same {variables} in every message", () => {
    const wrong = Object.keys(EN).filter((k) => [...args(EN[k])].sort().join() !== [...args(other[k] ?? "")].sort().join());
    expect(wrong).toEqual([]);
  });

  it("has no text left untranslated", () => {
    const untranslated = Object.keys(EN).filter((k) => other[k] === EN[k] && /[a-z]{3,}/i.test(EN[k]) && !SAME_OK.test(EN[k]) && !k.endsWith("pieces"));
    expect(untranslated).toEqual([]);
  });
});
