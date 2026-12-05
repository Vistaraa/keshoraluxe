"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2, Upload, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { LibraryButton } from "./MediaPicker";
import { btnCls, Notice } from "./ui";
import { isDirectImageSrc, MAX_IMAGE_UPLOAD_BYTES, MAX_IMAGE_UPLOAD_MB, sizedImageSrc } from "@/lib/images";

export interface UploadedImage {
  url: string;
  alt?: string | null;
}

async function upload(files: FileList): Promise<string[]> {
  const form = new FormData();
  for (const f of Array.from(files)) form.append("file", f);
  const res = await fetch("/api/admin/upload", { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
  if (!res.ok || !json.urls) throw new Error(json.error ?? "Upload failed");
  return json.urls;
}

/** Single-slot or multi-image uploader with clean side actions and reordering. */
export function ImageUploader({
  value,
  onChange,
  multiple = true,
  label = "Add images",
  library = true,
}: {
  value: UploadedImage[];
  onChange: (next: UploadedImage[]) => void;
  multiple?: boolean;
  label?: string;
  /** Offer the built-in photo library (off for product photos, which must be the real pieces). */
  library?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files);
    if (list.length > 12) {
      setError("Please upload up to 12 images at a time.");
      return;
    }
    for (const f of list) {
      if (f.size === 0) {
        setError(`“${f.name}” is empty (0 bytes).`);
        return;
      }
      if (f.size > MAX_IMAGE_UPLOAD_BYTES) {
        setError(`“${f.name}” is ${(f.size / (1024 * 1024)).toFixed(1)} MB — maximum ${MAX_IMAGE_UPLOAD_MB} MB per photo.`);
        return;
      }
      if (/\.(heic|heif)$/i.test(f.name) || f.type === "image/heic" || f.type === "image/heif") {
        setError(`“${f.name}” is an HEIC photo — please export as JPG, PNG, WebP, or AVIF first.`);
        return;
      }
    }
    setBusy(true);
    try {
      const urls = await upload(files);
      const added = urls.map((url) => ({ url, alt: "" }));
      onChange(multiple ? [...value, ...added] : added.slice(0, 1));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const hiddenInput = (
    <input
      ref={input}
      type="file"
      accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
      multiple={multiple}
      hidden
      onChange={async (e) => {
        await handleFiles(e.target.files);
        e.target.value = "";
      }}
    />
  );

  // Single-image mode: portrait preview on the left, tidy Rajshahi side action controls beside it.
  if (!multiple) {
    const img = value[0];
    return (
      <div>
        {hiddenInput}
        {error && (
          <div className="mb-3">
            <Notice kind="error">{error}</Notice>
          </div>
        )}
        <div className="flex flex-wrap items-start gap-4">
          <div className="relative aspect-[4/5] w-36 shrink-0 overflow-hidden border border-gold/50 bg-ivory shadow-[var(--shadow-card)] sm:w-40">
            {img ? (
              <>
                <Image
                  src={sizedImageSrc(img.url, 240)}
                  alt={img.alt ?? ""}
                  fill
                  unoptimized={isDirectImageSrc(img.url)}
                  onError={() => setError(`Could not preview uploaded photo (${img.url}).`)}
                  sizes="160px"
                  className="object-cover"
                />
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="absolute top-2 right-2 grid size-7 place-items-center bg-white/95 text-kumkum shadow transition hover:bg-kumkum hover:text-white"
                  aria-label="Remove image"
                >
                  <X className="size-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className={cn(
                  "flex size-full flex-col items-center justify-center gap-1.5 border border-dashed border-gold/50 bg-ivory/60 px-2 text-center text-xs font-medium text-maroon transition hover:bg-sandal/40",
                  busy && "opacity-60",
                )}
              >
                {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <ImagePlus className="size-6 text-gold-text" aria-hidden />}
                <span>{busy ? "Uploading…" : label}</span>
              </button>
            )}
          </div>

          <div className="flex min-w-[210px] flex-1 flex-col items-start gap-2.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => input.current?.click()}
                className={btnCls("primary", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9")}
              >
                {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />}
                <span>{img ? "Replace photo" : label}</span>
              </button>
              {library && (
                <LibraryButton
                  onPick={(url) => onChange([{ url, alt: "" }])}
                />
              )}
              {img && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className={btnCls("danger", "min-h-9 px-3 text-[11px] sm:min-h-9")}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-ink-soft">
              JPG, PNG, WebP or AVIF · max {MAX_IMAGE_UPLOAD_MB} MB.
              {img && (
                <span className="mt-0.5 block max-w-xs truncate font-mono text-[10px] text-maroon/80" title={img.url}>
                  {img.url}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Multi-image grid mode (Products gallery & Import URL helper)
  return (
    <div>
      {hiddenInput}
      {error && (
        <div className="mb-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {value.map((img, i) => (
          <li key={img.url} className="group relative overflow-hidden border border-gold/45 bg-ivory">
            <div className="relative aspect-[4/5]">
              <Image
                src={sizedImageSrc(img.url, 240)}
                alt={img.alt ?? ""}
                fill
                unoptimized={isDirectImageSrc(img.url)}
                onError={() => setError(`Could not preview uploaded photo (${img.url}).`)}
                sizes="200px"
                className="object-cover"
              />
            </div>
            {i === 0 && (
              <span className="absolute top-2 left-2 bg-maroon px-1.5 py-0.5 font-heading text-[10px] font-semibold tracking-wider text-gold-100 uppercase">
                Main
              </span>
            )}
            <div className="absolute top-2 right-2 flex flex-col gap-1">
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="grid size-7 place-items-center bg-white/95 text-kumkum shadow hover:bg-kumkum hover:text-white"
                aria-label="Remove image"
              >
                <X className="size-4" />
              </button>
              {i > 0 && (
                <button type="button" onClick={() => move(i, -1)} className="grid size-7 place-items-center bg-white/95 text-maroon shadow" aria-label="Move earlier">
                  <ArrowUp className="size-4" />
                </button>
              )}
              {i < value.length - 1 && (
                <button type="button" onClick={() => move(i, 1)} className="grid size-7 place-items-center bg-white/95 text-maroon shadow" aria-label="Move later">
                  <ArrowDown className="size-4" />
                </button>
              )}
            </div>
            <input
              value={img.alt ?? ""}
              onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, alt: e.target.value } : v)))}
              placeholder="Alt text (optional)"
              className="w-full border-t border-gold/30 bg-white px-2 py-1.5 text-xs outline-none"
            />
          </li>
        ))}

        <li>
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={cn(
              "flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-gold/55 bg-ivory/50 text-sm text-maroon transition hover:border-maroon hover:bg-sandal/40",
              busy && "opacity-60",
            )}
          >
            {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6 text-gold-text" />}
            {busy ? "Uploading…" : label}
            <span className="text-[11px] text-ink-soft">JPG, PNG, WebP, AVIF · max {MAX_IMAGE_UPLOAD_MB} MB</span>
          </button>
        </li>
      </ul>
      {library && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <LibraryButton
            onPick={(url) => onChange([...value.filter((v) => v.url !== url), { url, alt: "" }])}
          />
        </div>
      )}
    </div>
  );
}
