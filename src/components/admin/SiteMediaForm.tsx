"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { VideoPicker } from "@/components/admin/MediaPicker";
import { Notice, btnCls } from "@/components/admin/ui";
import { useFormAction } from "@/components/admin/useFormAction";
import { saveSiteMedia } from "@/lib/admin/site-media-actions";
import { SITE_MEDIA_FIELDS, type SiteMedia, type SiteMediaKey } from "@/lib/site-media";

export function SiteMediaForm({ initial }: { initial: SiteMedia }) {
  const [state, action, pending] = useFormAction(saveSiteMedia, null);
  const [values, setValues] = useState(initial);
  const set = (k: SiteMediaKey, v: string) => setValues((p) => ({ ...p, [k]: v }));
  const err = (k: string) => (state && !state.ok ? state.fields?.[k] : undefined);

  return (
    <form onSubmit={action} className="space-y-6">
      {SITE_MEDIA_FIELDS.map((f) => (
        <input key={f.key} type="hidden" name={f.key} value={values[f.key]} />
      ))}
      {state && (state.ok ? <Notice>{state.message}</Notice> : <Notice kind="error">{state.error}</Notice>)}
      <ul className="divide-y divide-line">
        {SITE_MEDIA_FIELDS.map((f) => (
          <li key={f.key} className="grid gap-3 py-5 first:pt-0 sm:grid-cols-[220px_1fr]">
            <div>
              <p className="text-sm font-semibold text-maroon">{f.label}</p>
              <p className="mt-1 text-xs text-ink-soft">{f.hint}</p>
              {err(f.key) && <p className="mt-1 text-xs text-kumkum">{err(f.key)}</p>}
            </div>
            {f.kind === "image" ? (
              <ImageUploader
                multiple={false}
                value={values[f.key] ? [{ url: values[f.key] }] : []}
                onChange={(i) => set(f.key, i[0]?.url ?? "")}
                label="Upload photo"
              />
            ) : (
              <VideoPicker value={values[f.key]} onChange={(v) => set(f.key, v)} />
            )}
          </li>
        ))}
      </ul>
      <div className="border-t border-line pt-4">
        <button type="submit" disabled={pending} className={btnCls("primary")}>
          {pending && <Loader2 className="size-4 animate-spin" />} Save photos & video
        </button>
      </div>
    </form>
  );
}
