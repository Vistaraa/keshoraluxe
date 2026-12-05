"use client";

import { useFormAction } from "@/components/admin/useFormAction";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { LangTabs } from "@/components/admin/LangTabs";
import { Checkbox, Field, Input, Notice, Select, Textarea, btnCls, type ActionResult } from "@/components/admin/ui";

export interface TaxonomyValues {
  id?: string;
  slug: string;
  name: { en: string; gu: string; hi: string };
  description: { en: string; gu: string; hi: string };
  image: string;
  banner: string;
  sortOrder: number;
  isActive: boolean;
  isFeatured?: boolean;
  makingType?: string;
  makingValue?: string;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/** Create/edit form shared by categories and collections. */
export function TaxonomyForm({
  kind,
  initial,
  save,
  remove,
  basePath,
}: {
  kind: "category" | "collection";
  initial: TaxonomyValues;
  save: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  remove: (id: string) => Promise<ActionResult>;
  basePath: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useFormAction(save, null);
  const [removing, startRemove] = useTransition();
  const [removeResult, setRemoveResult] = useState<ActionResult | null>(null);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [image, setImage] = useState(initial.image);
  const [banner, setBanner] = useState(initial.banner);
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);

  // After creating, open the new item for editing.
  useEffect(() => {
    if (state?.ok && !initial.id && state.id) router.replace(`${basePath}?edit=${state.id}&saved=1`);
  }, [state, initial.id, basePath, router]);

  const shown = removeResult ?? state;

  return (
    <form onSubmit={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="image" value={image} />
      <input type="hidden" name="banner" value={banner} />
      {shown && (shown.ok ? <Notice>{shown.message}</Notice> : <Notice kind="error">{shown.error}</Notice>)}

      <LangTabs>
        {(lang) => (
          <>
            <Field label="Name" error={err(`name.${lang}`)}>
              <Input
                name={`name_${lang}`}
                defaultValue={initial.name[lang]}
                lang={lang}
                onChange={lang === "en" && !slugTouched ? (e) => setSlug(slugify(e.target.value)) : undefined}
              />
            </Field>
            <Field label="Short description">
              <Textarea name={`description_${lang}`} defaultValue={initial.description[lang]} lang={lang} rows={2} />
            </Field>
          </>
        )}
      </LangTabs>

      <Field label="URL slug" error={err("slug")} hint={`/${kind === "category" ? "category" : "collections"}/${slug || "…"}`}>
        <Input
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
          }}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Tile image</span>
          <ImageUploader multiple={false} value={image ? [{ url: image }] : []} onChange={(imgs) => setImage(imgs[0]?.url ?? "")} label="Upload" />
          {err("image") && <p className="mt-1 text-xs text-kumkum">{err("image")}</p>}
        </div>
        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Page header photo</span>
          <ImageUploader multiple={false} value={banner ? [{ url: banner }] : []} onChange={(imgs) => setBanner(imgs[0]?.url ?? "")} label="Upload wide photo" />
          <p className="mt-1 text-[11px] text-ink-soft">Wide photo behind the page title. Empty = simple header.</p>
          {err("banner") && <p className="mt-1 text-xs text-kumkum">{err("banner")}</p>}
        </div>
      </div>

      {kind === "category" && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Default making type" hint="Suggested for new products">
            <Select name="makingType" defaultValue={initial.makingType ?? ""}>
              <option value="">None</option>
              <option value="PER_GRAM">₹ per gram</option>
              <option value="PERCENT">% of metal</option>
              <option value="FIXED">Fixed ₹</option>
            </Select>
          </Field>
          <Field label="Making value" error={err("makingValue")}>
            <Input name="makingValue" inputMode="decimal" defaultValue={initial.makingValue ?? ""} />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-2 items-end gap-3">
        <Field label="Sort order" hint="Lower shows first" error={err("sortOrder")}>
          <Input name="sortOrder" type="number" min={0} defaultValue={initial.sortOrder} />
        </Field>
        <div className="grid gap-1.5 pb-2">
          <Checkbox name="isActive" label="Visible on website" defaultChecked={initial.isActive} />
          {kind === "collection" && <Checkbox name="isFeatured" label="Featured on home page" defaultChecked={initial.isFeatured} />}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save changes" : `Create ${kind}`}
        </button>
        {initial.id && (
          <button
            type="button"
            disabled={removing}
            onClick={() => {
              if (!confirm(`Delete this ${kind}?`)) return;
              startRemove(async () => {
                const res = await remove(initial.id!);
                setRemoveResult(res);
                if (res.ok) router.replace(`${basePath}?deleted=1`);
              });
            }}
            className={btnCls("danger")}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}
