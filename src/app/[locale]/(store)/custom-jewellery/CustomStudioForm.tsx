"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CheckCircle2, ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { CornerFlourish, Lotus } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { submitCustomDesign } from "@/lib/shop/lead-actions";
import { cn } from "@/lib/cn";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";

const CATEGORIES = ["Bridal Set", "Necklace / Rani Haar", "Jhumkas / Earrings", "Bangles / Kada", "Engagement Ring", "Men's Kalgi / Brooch"];
const PURITIES = ["22K Hallmarked Gold", "18K Polki / Diamond", "22K Temple Antique", "925 Silver"];
const COLOURS = ["Yellow Gold", "Antique Matte", "Rose Gold", "White Gold / Platinum"];
const BUDGETS = ["Under ₹50,000", "₹50,000 – ₹1,50,000", "₹1,50,000 – ₹4,00,000", "₹4,00,000+"];

export function CustomStudioForm() {
  const locale = useLocale();
  const t = useTranslations("Custom");
  const tc = useTranslations("Contact");

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [purity, setPurity] = useState(PURITIES[0]);
  const [colour, setColour] = useState(COLOURS[0]);
  const [targetWeight, setTargetWeight] = useState("");
  const [budget, setBudget] = useState(BUDGETS[1]);
  const [weddingDate, setWeddingDate] = useState("");
  const [referenceUrl, setReferenceUrl] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [brief, setBrief] = useState("");
  const [website, setWebsite] = useState("");
  const [startedAt] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const onFilePick = async (files: FileList | null) => {
    if (!files || attachments.length >= 4) return;
    setUploading(true);
    setError(null);
    const next = [...attachments];
    for (const file of Array.from(files).slice(0, 4 - next.length)) {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/custom-upload", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? "Upload failed.");
        break;
      }
      next.push(data.url);
    }
    setAttachments(next);
    setUploading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await submitCustomDesign({
        category,
        purity,
        colour,
        targetWeight,
        budget,
        weddingDate,
        referenceUrl,
        attachments,
        name,
        phone,
        email,
        brief,
        locale,
        website,
        startedAt,
      });
      if (!res.ok) {
        const msgKey = res.error;
        setError(["name", "phone", "email", "message", "tooMany", "spam"].includes(msgKey) ? tc(`err_${msgKey}`) : tc("err_spam"));
        return;
      }
      setDone(true);
    });
  };

  if (done) {
    return (
      <div className="bg-jaali relative border border-gold/65 bg-ivory-dark/90 p-8 text-center shadow-[var(--shadow-float)] sm:p-12">
        <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-9 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-9 rotate-90 text-gold" />
        <CheckCircle2 className="mx-auto size-12 text-emerald" />
        <h2 className="mt-4 font-heading text-xl font-semibold tracking-[0.14em] text-maroon uppercase">{t("title")}</h2>
        <p className="mx-auto mt-3 max-w-lg text-base text-ink-soft">{t("done")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-jaali relative space-y-8 border border-gold/60 bg-ivory-dark/85 p-6 shadow-[var(--shadow-float)] sm:p-9">
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-9 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-9 rotate-90 text-gold/80" />

      <div className="relative space-y-3">
        <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> 01 · {t("step1")}
        </p>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "min-h-10 border px-3.5 py-1.5 font-heading text-xs tracking-wider uppercase transition",
                category === c ? "border-gold bg-maroon text-gold-100" : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/60",
                FOCUS_RING,
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="relative space-y-4 border-t border-gold/30 pt-6">
        <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> 02 · {t("step2")}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-maroon uppercase">Purity & Craft</span>
            <div className="flex flex-wrap gap-2">
              {PURITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPurity(p)}
                  className={cn(
                    "min-h-9 border px-3 py-1 text-xs transition",
                    purity === p ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory text-ink hover:border-gold",
                    FOCUS_RING,
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <span className="text-xs font-semibold text-maroon uppercase">Metal Tone</span>
            <div className="flex flex-wrap gap-2">
              {COLOURS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setColour(col)}
                  className={cn(
                    "min-h-9 border px-3 py-1 text-xs transition",
                    colour === col ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory text-ink hover:border-gold",
                    FOCUS_RING,
                  )}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label={t("targetWeight")}>
            {(fp) => (
              <input
                id={fp.id}
                type="text"
                value={targetWeight}
                onChange={(e) => setTargetWeight(e.target.value)}
                placeholder="e.g. 35 g"
                className={STORE_FIELD}
              />
            )}
          </FormField>
          <FormField label={t("budget")}>
            {(fp) => (
              <select id={fp.id} value={budget} onChange={(e) => setBudget(e.target.value)} className={STORE_FIELD}>
                {BUDGETS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label={t("weddingDate")}>
            {(fp) => <input id={fp.id} type="date" value={weddingDate} onChange={(e) => setWeddingDate(e.target.value)} className={STORE_FIELD} />}
          </FormField>
        </div>
      </div>

      <div className="relative space-y-4 border-t border-gold/30 pt-6">
        <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> 03 · {t("step3")}
        </p>

        <div className="space-y-2">
          <label className="inline-flex cursor-pointer items-center gap-2 border border-dashed border-gold/70 bg-ivory px-4 py-3 text-sm text-maroon transition hover:border-maroon hover:bg-sandal/40">
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4 text-gold-text" />}
            <span>{t("uploadHint")}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={uploading || attachments.length >= 4}
              onChange={(e) => onFilePick(e.target.files)}
              className="sr-only"
            />
          </label>
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-3 pt-2">
              {attachments.map((url) => (
                <div key={url} className="relative border border-gold/55 p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Uploaded design reference" className="size-20 object-cover" />
                  <button
                    type="button"
                    onClick={() => setAttachments((prev) => prev.filter((u) => u !== url))}
                    aria-label="Remove photo"
                    className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-maroon text-gold-100"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <FormField label={t("refUrl")}>
          {(fp) => (
            <input
              id={fp.id}
              type="url"
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              placeholder="https://..."
              className={STORE_FIELD}
            />
          )}
        </FormField>

        <FormField label={tc("message")} required>
          {(fp) => (
            <textarea
              id={fp.id}
              required
              rows={4}
              maxLength={1500}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe motif preferences, stonework (kundan, polki, ruby), matching outfits or heirloom redesign notes..."
              className={cn(STORE_FIELD, "h-auto py-2.5")}
            />
          )}
        </FormField>
      </div>

      <div className="relative space-y-4 border-t border-gold/30 pt-6">
        <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-kumkum uppercase">
          <Lotus className="h-3.5 text-gold" /> 04 · {t("step4")}
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label={tc("name")} required>
            {(fp) => <input id={fp.id} required type="text" value={name} onChange={(e) => setName(e.target.value)} className={STORE_FIELD} />}
          </FormField>
          <FormField label={tc("phone")} required>
            {(fp) => <input id={fp.id} required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" className={STORE_FIELD} />}
          </FormField>
          <FormField label={tc("email")}>
            {(fp) => <input id={fp.id} type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={STORE_FIELD} />}
          </FormField>
        </div>
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {error && (
        <p role="alert" className="relative border border-kumkum/40 bg-kumkum/10 px-4 py-3 text-sm text-kumkum">
          {error}
        </p>
      )}

      <div className="relative pt-2">
        <button type="submit" disabled={pending || uploading} className={buttonClass("maroon", "lg", "w-full sm:w-auto")}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {t("submit")}
        </button>
      </div>
    </form>
  );
}
