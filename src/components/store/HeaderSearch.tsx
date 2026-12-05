"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Search } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { formatINR } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

interface SuggestPayload {
  products: { slug: string; name: string; category: string; price: number | null; image: string | null }[];
  categories: { slug: string; name: string }[];
  collections: { slug: string; name: string }[];
}

export function HeaderSearch({ placeholder, submitLabel }: { placeholder: string; submitLabel: string }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [suggest, setSuggest] = useState<SuggestPayload | null>(null);
  const locale = useLocale();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggest(null);
      return;
    }
    const ac = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}&locale=${encodeURIComponent(locale)}`, {
        signal: ac.signal,
        cache: "no-store",
      })
        .then((r) => (r.ok ? (r.json() as Promise<SuggestPayload>) : null))
        .then((d) => {
          if (d) {
            setSuggest(d);
            setOpen(true);
          }
        })
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(timer);
      ac.abort();
    };
  }, [query, locale]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const hasResults = Boolean(suggest && (suggest.products.length || suggest.categories.length || suggest.collections.length));

  return (
    <div ref={rootRef} className="relative hidden lg:block">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          const q = query.trim();
          router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
        }}
        className="flex h-10 w-60 items-center gap-1.5 border-b border-line transition focus-within:border-gold-600 focus-within:ring-2 focus-within:ring-gold/30"
      >
        <label htmlFor="header-search-input" className="sr-only">
          {submitLabel}
        </label>
        <input
          id="header-search-input"
          type="search"
          value={query}
          onFocus={() => suggest && setOpen(true)}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent pl-1 text-sm text-ink placeholder:text-ink-soft/80 focus:outline-none"
        />
        <button
          type="submit"
          aria-label={submitLabel}
          className={cn("grid size-10 shrink-0 place-items-center text-gold-text transition hover:text-maroon", FOCUS_RING)}
        >
          <Search className="size-4" strokeWidth={1.6} aria-hidden />
        </button>
      </form>

      {open && hasResults && suggest && (
        <div
          role="region"
          aria-label={submitLabel}
          className="animate-[var(--animate-dropdown-in)] bg-ivory absolute top-full left-0 z-50 mt-2 w-80 border border-gold/60 shadow-[var(--shadow-modal)]"
        >
          {(suggest.categories.length > 0 || suggest.collections.length > 0) && (
            <div className="flex flex-wrap gap-1.5 border-b border-line bg-ivory-dark/70 px-3 py-2">
              {suggest.categories.map((c) => (
                <Link
                  key={`cat-${c.slug}`}
                  href={`/category/${c.slug}`}
                  onClick={() => setOpen(false)}
                  className={cn("border border-line bg-ivory px-2.5 py-1 text-xs font-medium text-maroon hover:border-gold", FOCUS_RING)}
                >
                  {c.name}
                </Link>
              ))}
              {suggest.collections.map((c) => (
                <Link
                  key={`col-${c.slug}`}
                  href={`/collections/${c.slug}`}
                  onClick={() => setOpen(false)}
                  className={cn("border border-line bg-ivory px-2.5 py-1 text-xs font-medium text-kumkum hover:border-gold", FOCUS_RING)}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          {suggest.products.length > 0 && (
            <ul className="divide-y divide-line">
              {suggest.products.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/product/${p.slug}`}
                    onClick={() => setOpen(false)}
                    className={cn("flex items-center gap-3 px-3 py-2.5 transition hover:bg-sandal/50", FOCUS_RING)}
                  >
                    <span className="relative size-11 shrink-0 overflow-hidden border border-line bg-sandal">
                      {p.image && <Image src={sizedImageSrc(p.image, 240)} alt="" fill sizes="44px" unoptimized={isDirectImageSrc(p.image)} className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display text-sm font-semibold text-maroon">{p.name}</span>
                      <span className="block truncate text-xs text-ink-soft">
                        {p.category}
                        {p.price !== null && ` · ${formatINR(p.price)}`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
