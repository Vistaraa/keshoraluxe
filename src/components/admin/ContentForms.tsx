"use client";

import { useFormAction } from "@/components/admin/useFormAction";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { VideoPicker } from "@/components/admin/MediaPicker";
import { LangTabs, type Lang } from "@/components/admin/LangTabs";
import { Checkbox, Field, Input, Notice, Select, Textarea, btnCls, type ActionResult } from "@/components/admin/ui";
import { deleteBanner, deleteTestimonial, saveBanner, saveTestimonial } from "@/lib/admin/content";

type L3 = Record<Lang, string>;

function useSaved(state: ActionResult | null, isNew: boolean, basePath: string) {
  const router = useRouter();
  useEffect(() => {
    if (state?.ok && isNew && state.id) router.replace(`${basePath}?edit=${state.id}&saved=1`);
  }, [state, isNew, basePath, router]);
}

function DeleteButton({ id, remove, basePath, onResult }: { id: string; remove: (id: string) => Promise<ActionResult>; basePath: string; onResult: (r: ActionResult) => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className={btnCls("danger")}
      onClick={() => {
        if (!confirm("Delete this item?")) return;
        start(async () => {
          const res = await remove(id);
          onResult(res);
          if (res.ok) router.replace(`${basePath}?deleted=1`);
        });
      }}
    >
      <Trash2 className="size-4" /> Delete
    </button>
  );
}

// ─── Banner ────────────────────────────────────────────────────────────

export interface BannerValues {
  id?: string;
  eyebrow: L3;
  title: L3;
  subtitle: L3;
  ctaLabel: L3;
  ctaHref: string;
  image: string;
  imageMob: string;
  video: string;
  sortOrder: number;
  isActive: boolean;
}

export function BannerForm({ initial }: { initial: BannerValues }) {
  const [state, action, pending] = useFormAction(saveBanner, null);
  const [removed, setRemoved] = useState<ActionResult | null>(null);
  const [image, setImage] = useState(initial.image);
  const [imageMob, setImageMob] = useState(initial.imageMob);
  const [video, setVideo] = useState(initial.video);
  useSaved(state, !initial.id, "/admin/banners");
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);
  const shown = removed ?? state;

  return (
    <form onSubmit={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="image" value={image} />
      <input type="hidden" name="imageMob" value={imageMob} />
      <input type="hidden" name="video" value={video} />
      {shown && (shown.ok ? <Notice>{shown.message}</Notice> : <Notice kind="error">{shown.error}</Notice>)}

      <LangTabs>
        {(lang) => (
          <>
            <Field label="Small line above title">
              <Input name={`eyebrow_${lang}`} defaultValue={initial.eyebrow[lang]} lang={lang} placeholder="e.g. The Rajwadi Bridal Edit" />
            </Field>
            <Field label="Title" error={err(`title.${lang}`)}>
              <Input name={`title_${lang}`} defaultValue={initial.title[lang]} lang={lang} />
            </Field>
            <Field label="Subtitle">
              <Textarea name={`subtitle_${lang}`} defaultValue={initial.subtitle[lang]} lang={lang} rows={2} />
            </Field>
            <Field label="Button text">
              <Input name={`ctaLabel_${lang}`} defaultValue={initial.ctaLabel[lang]} lang={lang} placeholder="e.g. Explore Bridal" />
            </Field>
          </>
        )}
      </LangTabs>
      <Field label="Button link" error={err("ctaHref")} hint="A page on this site like /collections/rajwadi-bridal">
        <Input name="ctaHref" defaultValue={initial.ctaHref} />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Image *</span>
          <ImageUploader multiple={false} value={image ? [{ url: image }] : []} onChange={(i) => setImage(i[0]?.url ?? "")} label="Upload" />
          {err("image") && <p className="mt-1 text-xs text-kumkum">{err("image")}</p>}
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Phone image (optional)</span>
          <ImageUploader multiple={false} value={imageMob ? [{ url: imageMob }] : []} onChange={(i) => setImageMob(i[0]?.url ?? "")} label="Upload" />
        </div>
      </div>
      <div>
        <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Background video (optional)</span>
        <VideoPicker value={video} onChange={setVideo} />
        <p className="mt-1 text-[11px] text-ink-soft">Plays silently on a loop; the image shows first and on slow connections.</p>
        {err("video") && <p className="mt-1 text-xs text-kumkum">{err("video")}</p>}
      </div>
      <div className="grid grid-cols-2 items-end gap-3">
        <Field label="Order" hint="Lower shows first">
          <Input name="sortOrder" type="number" min={0} defaultValue={initial.sortOrder} />
        </Field>
        <div className="pb-2">
          <Checkbox name="isActive" label="Show on home page" defaultChecked={initial.isActive} />
        </div>
      </div>
      <div className="flex justify-between border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save banner" : "Create banner"}
        </button>
        {initial.id && <DeleteButton id={initial.id} remove={deleteBanner} basePath="/admin/banners" onResult={setRemoved} />}
      </div>
    </form>
  );
}

// ─── Testimonial ───────────────────────────────────────────────────────

export interface TestimonialValues {
  id?: string;
  name: string;
  city: string;
  quote: L3;
  rating: number;
  sortOrder: number;
  isActive: boolean;
}

export function TestimonialForm({ initial }: { initial: TestimonialValues }) {
  const [state, action, pending] = useFormAction(saveTestimonial, null);
  const [removed, setRemoved] = useState<ActionResult | null>(null);
  useSaved(state, !initial.id, "/admin/testimonials");
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);
  const shown = removed ?? state;

  return (
    <form onSubmit={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      {shown && (shown.ok ? <Notice>{shown.message}</Notice> : <Notice kind="error">{shown.error}</Notice>)}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Customer name" error={err("name")}>
          <Input name="name" defaultValue={initial.name} />
        </Field>
        <Field label="City">
          <Input name="city" defaultValue={initial.city} />
        </Field>
      </div>
      <LangTabs>
        {(lang) => (
          <Field label="Quote" error={err(`quote.${lang}`)}>
            <Textarea name={`quote_${lang}`} defaultValue={initial.quote[lang]} lang={lang} rows={4} />
          </Field>
        )}
      </LangTabs>
      <div className="grid grid-cols-3 items-end gap-3">
        <Field label="Stars">
          <Select name="rating" defaultValue={initial.rating}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Order">
          <Input name="sortOrder" type="number" min={0} defaultValue={initial.sortOrder} />
        </Field>
        <div className="pb-2">
          <Checkbox name="isActive" label="Visible" defaultChecked={initial.isActive} />
        </div>
      </div>
      <div className="flex justify-between border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save" : "Add testimonial"}
        </button>
        {initial.id && <DeleteButton id={initial.id} remove={deleteTestimonial} basePath="/admin/testimonials" onResult={setRemoved} />}
      </div>
    </form>
  );
}
