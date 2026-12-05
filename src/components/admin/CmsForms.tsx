"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { LangTabs, type Lang } from "@/components/admin/LangTabs";
import { MarkdownField } from "@/components/admin/MarkdownField";
import { useFormAction } from "@/components/admin/useFormAction";
import { Checkbox, Field, Input, Notice, Select, Textarea, btnCls, type ActionResult } from "@/components/admin/ui";
import { deleteFaq, deletePost, saveFaq, savePage, savePost } from "@/lib/admin/cms";

type L3 = Record<Lang, string>;

function Result({ state }: { state: ActionResult | null }) {
  if (!state) return null;
  return state.ok ? <Notice>{state.message}</Notice> : <Notice kind="error">{state.error}</Notice>;
}

// ─── Page ──────────────────────────────────────────────────────────────

export function PageForm({ id, title, body, seoDesc, isPublished, path }: { id: string; title: L3; body: L3; seoDesc: L3; isPublished: boolean; path: string }) {
  const router = useRouter();
  const [state, action, pending] = useFormAction<ActionResult | null>(savePage, null);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  return (
    <form onSubmit={action} className="space-y-5">
      <input type="hidden" name="id" value={id} />
      <Result state={state} />
      <LangTabs missing={(["gu", "hi"] as const).filter((l) => !body[l])}>
        {(lang) => (
          <>
            <Field label="Title">
              <Input name={`title_${lang}`} defaultValue={title[lang]} lang={lang} />
            </Field>
            <Field label="Page text" hint={lang !== "en" ? "Leave empty to show the English text" : undefined}>
              <MarkdownField name={`body_${lang}`} defaultValue={body[lang]} lang={lang} />
            </Field>
            <Field label="Google description (optional, ~160 characters)">
              <Textarea name={`seoDesc_${lang}`} defaultValue={seoDesc[lang]} rows={2} maxLength={200} lang={lang} />
            </Field>
          </>
        )}
      </LangTabs>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
        <Checkbox name="isPublished" label={`Published — visible at ${path}`} defaultChecked={isPublished} />
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} Save
        </button>
      </div>
    </form>
  );
}

// ─── Journal ───────────────────────────────────────────────────────────

export interface PostValues {
  id?: string;
  slug: string;
  title: L3;
  excerpt: L3;
  body: L3;
  cover: string;
  publish: boolean;
  publishedOn: string;
}

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

export function PostForm({ initial }: { initial: PostValues }) {
  const router = useRouter();
  const [state, action, pending] = useFormAction<ActionResult | null>(savePost, null);
  const [removed, setRemoved] = useState<ActionResult | null>(null);
  const [removing, startRemove] = useTransition();
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!!initial.id);
  const [cover, setCover] = useState(initial.cover);
  useEffect(() => {
    if (state?.ok && !initial.id && state.id) router.replace(`/admin/journal?edit=${state.id}&saved=1`);
    else if (state?.ok) router.refresh();
  }, [state, initial.id, router]);

  return (
    <form onSubmit={action} className="space-y-5">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="cover" value={cover} />
      <Result state={removed ?? state} />
      <LangTabs missing={(["gu", "hi"] as const).filter((l) => !initial.body[l])}>
        {(lang) => (
          <>
            <Field label="Title">
              <Input name={`title_${lang}`} defaultValue={initial.title[lang]} lang={lang} onChange={lang === "en" && !slugTouched ? (e) => setSlug(slugify(e.target.value)) : undefined} />
            </Field>
            <Field label="Summary (shown on the Journal list)">
              <Textarea name={`excerpt_${lang}`} defaultValue={initial.excerpt[lang]} rows={2} maxLength={300} lang={lang} />
            </Field>
            <Field label="Story">
              <MarkdownField name={`body_${lang}`} defaultValue={initial.body[lang]} lang={lang} />
            </Field>
          </>
        )}
      </LangTabs>
      <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
        <div>
          <span className="mb-1.5 block text-xs font-semibold tracking-wide text-ink-soft uppercase">Cover image</span>
          <ImageUploader multiple={false} value={cover ? [{ url: cover }] : []} onChange={(i) => setCover(i[0]?.url ?? "")} label="Upload" />
        </div>
        <div className="space-y-4">
          <Field label="URL" error={state && !state.ok ? state.fields?.slug : undefined} hint={`/journal/${slug || "…"}`}>
            <Input name="slug" value={slug} onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} />
          </Field>
          <Field label="Publish date" hint="Empty = today">
            <Input name="publishedOn" type="date" defaultValue={initial.publishedOn} />
          </Field>
          <Checkbox name="publish" label="Published" defaultChecked={initial.publish} />
        </div>
      </div>
      <div className="flex justify-between border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save story" : "Create story"}
        </button>
        {initial.id && (
          <button
            type="button"
            disabled={removing}
            className={btnCls("danger")}
            onClick={() => {
              if (!confirm("Delete this story?")) return;
              startRemove(async () => {
                const res = await deletePost(initial.id!);
                setRemoved(res);
                if (res.ok) router.replace("/admin/journal?deleted=1");
              });
            }}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}

// ─── FAQ ───────────────────────────────────────────────────────────────

export interface FaqValues {
  id?: string;
  category: string;
  question: L3;
  answer: L3;
  sortOrder: number;
  isActive: boolean;
  showOnHome: boolean;
}

export function FaqForm({ initial }: { initial: FaqValues }) {
  const router = useRouter();
  const [state, action, pending] = useFormAction<ActionResult | null>(saveFaq, null);
  const [removed, setRemoved] = useState<ActionResult | null>(null);
  const [removing, startRemove] = useTransition();
  useEffect(() => {
    if (state?.ok && !initial.id && state.id) router.replace(`/admin/faq?edit=${state.id}&saved=1`);
    else if (state?.ok) router.refresh();
  }, [state, initial.id, router]);
  return (
    <form onSubmit={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <Result state={removed ?? state} />
      <LangTabs>
        {(lang) => (
          <>
            <Field label="Question">
              <Input name={`question_${lang}`} defaultValue={initial.question[lang]} lang={lang} />
            </Field>
            <Field label="Answer" hint="Links: [text](/page)">
              <Textarea name={`answer_${lang}`} defaultValue={initial.answer[lang]} rows={4} lang={lang} />
            </Field>
          </>
        )}
      </LangTabs>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <Select name="category" defaultValue={initial.category}>
            <option value="pricing">Pricing</option>
            <option value="quality">Hallmark & quality</option>
            <option value="orders">Orders & delivery</option>
            <option value="general">General</option>
          </Select>
        </Field>
        <Field label="Order">
          <Input name="sortOrder" type="number" min={0} defaultValue={initial.sortOrder} />
        </Field>
      </div>
      <div className="flex flex-wrap gap-4">
        <Checkbox name="isActive" label="Visible" defaultChecked={initial.isActive} />
        <Checkbox name="showOnHome" label="Show on home page" defaultChecked={initial.showOnHome} />
      </div>
      <div className="flex justify-between border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} {initial.id ? "Save" : "Add question"}
        </button>
        {initial.id && (
          <button
            type="button"
            disabled={removing}
            className={btnCls("danger")}
            onClick={() => {
              if (!confirm("Delete this question?")) return;
              startRemove(async () => {
                const res = await deleteFaq(initial.id!);
                setRemoved(res);
                if (res.ok) router.replace("/admin/faq?deleted=1");
              });
            }}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        )}
      </div>
    </form>
  );
}
