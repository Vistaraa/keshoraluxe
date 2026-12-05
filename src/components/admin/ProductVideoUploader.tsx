"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Film, Loader2, Upload, X } from "lucide-react";
import { btnCls, Input } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { MEDIA_VIDEOS } from "@/lib/media-library";

const MAX_VIDEOS = 2;
const MAX_VIDEO_BYTES = 8 * 1024 * 1024;

async function uploadVideos(files: File[]): Promise<string[]> {
  const form = new FormData();
  for (const f of files) form.append("file", f);
  const res = await fetch("/api/admin/upload?kind=video", { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
  if (!res.ok || !json.urls) throw new Error(json.error ?? "Video upload failed");
  return json.urls;
}

/** Upload up to 2 MP4 videos (max 8 MB each) or pick from built-in / Cloudinary URLs. */
export function ProductVideoUploader({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customUrl, setCustomUrl] = useState("");
  const [showAlt, setShowAlt] = useState(false);

  const remaining = MAX_VIDEOS - value.length;

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...value];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const addUrls = (urls: string[]) => {
    const merged = [...value];
    for (const u of urls) {
      if (merged.length >= MAX_VIDEOS) break;
      if (u && !merged.includes(u)) merged.push(u);
    }
    onChange(merged);
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setError(null);
    const chosen = Array.from(fileList).slice(0, remaining);
    if (chosen.length === 0) {
      setError(`Maximum ${MAX_VIDEOS} videos per product reached.`);
      return;
    }
    for (const f of chosen) {
      if (!f.name.toLowerCase().endsWith(".mp4") && f.type !== "video/mp4") {
        setError(`“${f.name}” is not an MP4 video.`);
        return;
      }
      if (f.size > MAX_VIDEO_BYTES) {
        setError(`“${f.name}” exceeds the 8 MB limit per video.`);
        return;
      }
    }

    setBusy(true);
    try {
      const urls = await uploadVideos(chosen);
      addUrls(urls);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-heading text-[11px] font-semibold tracking-[0.12em] text-maroon/85 uppercase">
          Piece videos (MP4, optional · max {MAX_VIDEOS} videos · 8 MB each)
        </span>
        <span className="border border-gold/50 bg-gold-50 px-2 py-0.5 font-heading text-[10px] font-semibold text-maroon uppercase tabular-nums">
          {value.length} / {MAX_VIDEOS} videos
        </span>
      </div>

      <input
        ref={input}
        type="file"
        accept="video/mp4,.mp4"
        multiple={remaining > 1}
        hidden
        onChange={async (e) => {
          await handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        {value.map((url, i) => (
          <div key={url} className="relative overflow-hidden border border-gold/50 bg-ivory shadow-[var(--shadow-card)]">
            <video src={url} controls muted playsInline preload="metadata" className="aspect-video w-full bg-maroon-950 object-cover" />
            <div className="flex items-center justify-between gap-2 border-t border-gold/30 bg-[#fffdf8] px-2.5 py-2">
              <span className="font-heading text-[10px] font-semibold tracking-[0.12em] text-maroon uppercase">
                Video {i + 1}
              </span>
              <div className="flex items-center gap-1">
                {value.length > 1 && i > 0 && (
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    aria-label="Move earlier"
                    className="grid size-7 place-items-center border border-line bg-white text-maroon hover:border-maroon"
                  >
                    <ArrowLeft className="size-3.5" />
                  </button>
                )}
                {value.length > 1 && i < value.length - 1 && (
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    aria-label="Move later"
                    className="grid size-7 place-items-center border border-line bg-white text-maroon hover:border-maroon"
                  >
                    <ArrowRight className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  aria-label={`Remove video ${i + 1}`}
                  className="grid size-7 place-items-center border border-kumkum/40 bg-white text-kumkum hover:bg-kumkum hover:text-white"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className={cn(
              "flex aspect-video w-full flex-col items-center justify-center gap-2 border-2 border-dashed border-gold/55 bg-ivory/60 px-4 text-center text-maroon transition hover:border-maroon hover:bg-sandal/40",
              busy && "opacity-60",
            )}
          >
            {busy ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <Upload className="size-6 text-gold-text" aria-hidden />}
            <span className="font-heading text-xs font-semibold tracking-[0.12em] uppercase">
              {busy ? "Uploading MP4…" : "Upload MP4 Video"}
            </span>
            <span className="text-[11px] text-ink-soft">
              MP4 only · max 8 MB per video ({remaining} slot{remaining === 1 ? "" : "s"} left)
            </span>
          </button>
        )}
      </div>

      {remaining > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowAlt((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:text-kumkum"
          >
            <Film className="size-3.5 text-gold-text" aria-hidden />
            {showAlt ? "Hide library / external link" : "Or choose library video / paste Cloudinary link"}
          </button>

          {showAlt && (
            <div className="mt-2.5 space-y-2.5 border border-gold/35 bg-ivory/50 p-3">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MEDIA_VIDEOS.map((mv) => {
                  const picked = value.includes(mv.src);
                  return (
                    <button
                      key={mv.src}
                      type="button"
                      disabled={picked || remaining <= 0}
                      onClick={() => addUrls([mv.src])}
                      className={cn(
                        "relative aspect-video overflow-hidden border text-left transition",
                        picked ? "border-emerald opacity-60" : "border-gold/40 hover:border-maroon",
                      )}
                    >
                      <Image src={mv.poster} alt="" fill sizes="160px" className="object-cover" />
                      <span className="absolute inset-x-0 bottom-0 truncate bg-maroon-950/75 px-1.5 py-0.5 text-[10px] text-gold-100">
                        {picked ? "Added ✓" : mv.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/…/video/upload/….mp4"
                  className="text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = customUrl.trim();
                    if (!trimmed) return;
                    addUrls([trimmed]);
                    setCustomUrl("");
                  }}
                  className={btnCls("outline", "btn-rajshahi--sm min-h-9 shrink-0 px-3 text-[11px] sm:min-h-9")}
                >
                  Add Link
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-kumkum">
          {error}
        </p>
      )}
    </div>
  );
}
