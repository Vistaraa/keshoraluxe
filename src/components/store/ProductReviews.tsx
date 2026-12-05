"use client";

import { useState, useTransition } from "react";
import { useFormatter } from "next-intl";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import { CornerFlourish, OrnamentDivider, SectionHeading } from "@/components/royal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { cn } from "@/lib/cn";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";

export interface ReviewItem {
  id: string;
  name: string;
  rating: number;
  title: string | null;
  body: string | null;
  createdAt: string;
}

export interface ReviewLabels {
  title: string;
  countText: string;
  empty: string;
  write: string;
  name: string;
  rating: string;
  headline: string;
  body: string;
  submit: string;
  pending: string;
  error: string;
}

export function ProductReviews({
  slug,
  initialReviews,
  labels,
}: {
  slug: string;
  initialReviews: ReviewItem[];
  labels: ReviewLabels;
}) {
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const avg = initialReviews.length
    ? (initialReviews.reduce((s, r) => s + r.rating, 0) / initialReviews.length).toFixed(1)
    : null;

  return (
    <section className="border-t border-gold/45 bg-ivory py-14 sm:py-20" id="reviews">
      <div className="container-royal max-w-4xl">
        <SectionHeading eyebrow={avg ? `${avg} / 5 · ${labels.countText}` : undefined} title={labels.title} />

        {initialReviews.length === 0 ? (
          <p className="mt-8 text-center font-display text-lg text-ink-soft italic">{labels.empty}</p>
        ) : (
          <ul className="mt-10 grid gap-5 sm:grid-cols-2">
            {initialReviews.map((r) => (
              <li key={r.id} className="bg-jaali relative border border-gold/55 bg-ivory-dark/90 p-6 shadow-[var(--shadow-card)]">
                <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/20" />
                <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/70" />
                <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/70" />
                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex gap-1 text-gold-600" role="img" aria-label={`${r.rating} / 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn("size-4", i < r.rating ? "fill-current" : "text-line")}
                        aria-hidden
                      />
                    ))}
                  </div>
                  <span className="text-xs text-ink-soft">{format.dateTime(new Date(r.createdAt), { dateStyle: "medium" })}</span>
                </div>
                {r.title && <h3 className="relative mt-3 font-display text-lg font-semibold text-maroon">{r.title}</h3>}
                {r.body && <p className="relative mt-2 text-sm leading-relaxed text-ink-soft">{r.body}</p>}
                <p className="relative mt-4 font-heading text-xs tracking-[0.14em] text-gold-text uppercase">— {r.name}</p>
              </li>
            ))}
          </ul>
        )}

        <OrnamentDivider className="mt-10" />

        <div className="mt-8 text-center">
          {status?.ok ? (
            <p role="status" className="mx-auto inline-flex items-center gap-2 border border-emerald/40 bg-emerald/5 px-5 py-3 text-sm text-emerald">
              <CheckCircle2 className="size-4 shrink-0" aria-hidden /> {status.text}
            </p>
          ) : !open ? (
            <Button variant="outline" onClick={() => setOpen(true)}>
              {labels.write}
            </Button>
          ) : (
            <form
              className="mx-auto mt-6 max-w-xl space-y-4 border border-gold/50 bg-ivory-dark p-6 text-left sm:p-8"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim().length < 2 || body.trim().length < 5) {
                  setStatus({ ok: false, text: labels.error });
                  return;
                }
                start(async () => {
                  setStatus(null);
                  const res = await fetch(`/api/products/${encodeURIComponent(slug)}/reviews`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name, rating, title, body, website, startedAt }),
                  });
                  if (!res.ok) {
                    setStatus({ ok: false, text: labels.error });
                    return;
                  }
                  setName("");
                  setTitle("");
                  setBody("");
                  setStatus({ ok: true, text: labels.pending });
                });
              }}
            >
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="absolute -left-[9999px] h-0 w-0 opacity-0"
                aria-hidden
              />
              <fieldset>
                <legend className="mb-1.5 text-xs font-semibold tracking-wide text-ink-soft">{labels.rating}</legend>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-pressed={rating === n}
                      aria-label={`${n} / 5`}
                      className={cn(
                        "grid size-11 place-items-center border transition",
                        rating >= n ? "border-gold bg-maroon text-gold-200" : "border-line bg-ivory text-ink-soft hover:border-gold",
                        FOCUS_RING,
                      )}
                    >
                      <Star className={cn("size-4", rating >= n && "fill-current")} aria-hidden />
                    </button>
                  ))}
                </div>
              </fieldset>
              <FormField label={labels.name} required>
                {({ id, invalid, describedBy }) => (
                  <input
                    id={id}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className={STORE_FIELD}
                    required
                  />
                )}
              </FormField>
              <FormField label={labels.headline}>
                {({ id }) => <input id={id} value={title} onChange={(e) => setTitle(e.target.value)} className={STORE_FIELD} maxLength={120} />}
              </FormField>
              <FormField label={labels.body} required>
                {({ id, invalid, describedBy }) => (
                  <textarea
                    id={id}
                    rows={4}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    className={cn(STORE_FIELD, "h-auto py-2")}
                    maxLength={1000}
                    required
                  />
                )}
              </FormField>
              {status && !status.ok && (
                <p role="alert" className="text-sm text-kumkum">
                  {status.text}
                </p>
              )}
              <Button type="submit" variant="maroon" disabled={pending}>
                {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} {labels.submit}
              </Button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
