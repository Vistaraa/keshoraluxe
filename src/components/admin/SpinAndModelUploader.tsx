"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Box, Loader2, Rotate3d, Trash2, Upload, X } from "lucide-react";
import { btnCls, Input } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { isDirectImageSrc, MAX_MODEL3D_UPLOAD_BYTES, MAX_MODEL3D_UPLOAD_MB, sizedImageSrc } from "@/lib/images";

const MAX_SPIN_FRAMES = 48;

async function uploadAdminFiles(kind: "spin" | "model3d", files: File[]): Promise<string[]> {
  const form = new FormData();
  for (const f of files) form.append("file", f);
  const res = await fetch(`/api/admin/upload?kind=${kind}`, { method: "POST", body: form });
  const json = (await res.json().catch(() => ({}))) as { urls?: string[]; error?: string };
  if (!res.ok || !json.urls) throw new Error(json.error ?? "Upload failed");
  return json.urls;
}

/** Upload ordered 360° turntable image frames (up to 48) and/or a real-time `.glb` 3D model. */
export function SpinAndModelUploader({
  spinFrames,
  onChangeFrames,
  model3dUrl,
  onChangeModel3dUrl,
}: {
  spinFrames: string[];
  onChangeFrames: (next: string[]) => void;
  model3dUrl: string;
  onChangeModel3dUrl: (next: string) => void;
}) {
  const spinInput = useRef<HTMLInputElement>(null);
  const modelInput = useRef<HTMLInputElement>(null);
  const [spinBusy, setSpinBusy] = useState(false);
  const [modelBusy, setModelBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [showModelUrl, setShowModelUrl] = useState(false);
  const [manualModelUrl, setManualModelUrl] = useState(model3dUrl);

  const handleSpinFiles = async (fileList: FileList | null) => {
    if (!fileList?.length) return;
    setError(null);
    const remaining = MAX_SPIN_FRAMES - spinFrames.length;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_SPIN_FRAMES} spin frames reached.`);
      return;
    }
    const sorted = Array.from(fileList)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }))
      .slice(0, remaining);

    setSpinBusy(true);
    try {
      const urls = await uploadAdminFiles("spin", sorted);
      onChangeFrames([...spinFrames, ...urls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload 360° frames");
    } finally {
      setSpinBusy(false);
    }
  };

  const handleModelFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    setError(null);
    if (!file.name.toLowerCase().endsWith(".glb")) {
      setError(`“${file.name}” must be a binary .glb 3D model file.`);
      return;
    }
    if (file.size > MAX_MODEL3D_UPLOAD_BYTES) {
      setError(`“${file.name}” exceeds the ${MAX_MODEL3D_UPLOAD_MB} MB limit.`);
      return;
    }

    setModelBusy(true);
    try {
      const [url] = await uploadAdminFiles("model3d", [file]);
      if (url) {
        onChangeModel3dUrl(url);
        setManualModelUrl(url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload 3D model");
    } finally {
      setModelBusy(false);
    }
  };

  const moveFrame = (idx: number, dir: -1 | 1) => {
    const next = [...spinFrames];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onChangeFrames(next);
  };

  return (
    <div className="space-y-6">
      {/* 1. 360° Turntable Image Sequence */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-[11px] font-semibold tracking-[0.12em] text-maroon/85 uppercase">
            360° Turntable Frames (24–36 JPG/WebP photos · max {MAX_SPIN_FRAMES})
          </span>
          <span className="border border-gold/50 bg-gold-50 px-2 py-0.5 font-heading text-[10px] font-semibold text-maroon uppercase tabular-nums">
            {spinFrames.length} / {MAX_SPIN_FRAMES} frames
          </span>
        </div>

        <input
          ref={spinInput}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
          multiple
          hidden
          onChange={(e) => {
            handleSpinFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={spinBusy || spinFrames.length >= MAX_SPIN_FRAMES}
            onClick={() => spinInput.current?.click()}
            className={btnCls("ghost", "h-9 px-3.5 text-xs")}
          >
            {spinBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Rotate3d className="size-3.5" />}
            {spinFrames.length ? "Add more frames" : "Upload 360° sequence"}
          </button>
          {spinFrames.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onChangeFrames([]);
                setPreviewIdx(0);
              }}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-kumkum/30 px-3 text-xs font-medium text-kumkum hover:bg-kumkum/5"
            >
              <Trash2 className="size-3.5" /> Clear frames
            </button>
          )}
        </div>

        {spinFrames.length > 0 && (
          <div className="space-y-3 rounded-md border border-gold/35 bg-ivory/65 p-3">
            {spinFrames.length >= 2 && (
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative size-20 shrink-0 overflow-hidden rounded border border-gold/45 bg-ivory">
                  <Image
                    src={sizedImageSrc(spinFrames[Math.min(previewIdx, spinFrames.length - 1)]!, 240)}
                    alt="360 preview"
                    fill
                    unoptimized={isDirectImageSrc(spinFrames[Math.min(previewIdx, spinFrames.length - 1)]!)}
                    className="object-cover"
                  />
                </div>
                <div className="min-w-48 flex-1 space-y-1">
                  <p className="text-xs font-medium text-maroon">
                    Scrub preview · Frame {Math.min(previewIdx + 1, spinFrames.length)} of {spinFrames.length}
                  </p>
                  <input
                    type="range"
                    min={0}
                    max={spinFrames.length - 1}
                    value={Math.min(previewIdx, spinFrames.length - 1)}
                    onChange={(e) => setPreviewIdx(Number(e.target.value))}
                    className="w-full cursor-pointer accent-maroon"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {spinFrames.map((url, idx) => (
                <div key={`${url}-${idx}`} className="group relative rounded border border-gold/30 bg-ivory p-1">
                  <div className="relative aspect-square overflow-hidden rounded-xs">
                    <Image
                      src={sizedImageSrc(url, 240)}
                      alt={`Frame ${idx + 1}`}
                      fill
                      unoptimized={isDirectImageSrc(url)}
                      className="object-cover"
                    />
                    <span className="absolute top-0.5 left-0.5 bg-maroon-950/75 px-1 text-[9px] font-semibold text-gold-100 tabular-nums">
                      {idx + 1}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveFrame(idx, -1)}
                      aria-label="Move frame left"
                      className="rounded p-0.5 text-ink-soft hover:bg-sandal/60 disabled:opacity-30"
                    >
                      <ArrowLeft className="size-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === spinFrames.length - 1}
                      onClick={() => moveFrame(idx, 1)}
                      aria-label="Move frame right"
                      className="rounded p-0.5 text-ink-soft hover:bg-sandal/60 disabled:opacity-30"
                    >
                      <ArrowRight className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeFrames(spinFrames.filter((_, i) => i !== idx))}
                      aria-label="Remove frame"
                      className="rounded p-0.5 text-kumkum hover:bg-kumkum/10"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Real-Time 3D CAD Model (.glb) */}
      <div className="space-y-3 border-t border-gold/25 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-heading text-[11px] font-semibold tracking-[0.12em] text-maroon/85 uppercase">
            Real-Time 3D CAD Model (.glb · max {MAX_MODEL3D_UPLOAD_MB} MB · optional)
          </span>
          {model3dUrl && (
            <span className="border border-emerald/40 bg-emerald/10 px-2 py-0.5 font-heading text-[10px] font-semibold text-emerald uppercase">
              Active 3D Scene
            </span>
          )}
        </div>

        <input
          ref={modelInput}
          type="file"
          accept=".glb,model/gltf-binary"
          hidden
          onChange={(e) => {
            handleModelFile(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={modelBusy}
            onClick={() => modelInput.current?.click()}
            className={btnCls("ghost", "h-9 px-3.5 text-xs")}
          >
            {modelBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Box className="size-3.5" />}
            {model3dUrl ? "Replace .glb 3D model" : "Upload .glb 3D model"}
          </button>
          <button
            type="button"
            onClick={() => setShowModelUrl((s) => !s)}
            className={cn(btnCls("ghost", "h-9 px-3 text-xs"))}
          >
            <Upload className="size-3.5" /> Paste .glb URL
          </button>
          {model3dUrl && (
            <button
              type="button"
              onClick={() => {
                onChangeModel3dUrl("");
                setManualModelUrl("");
              }}
              className="inline-flex h-9 items-center gap-1 rounded-md border border-kumkum/30 px-3 text-xs font-medium text-kumkum hover:bg-kumkum/5"
            >
              <X className="size-3.5" /> Remove .glb
            </button>
          )}
        </div>

        {model3dUrl && (
          <p className="truncate rounded border border-gold/30 bg-ivory px-3 py-2 text-xs text-maroon">
            <strong>Linked 3D Model:</strong> {model3dUrl}
          </p>
        )}

        {showModelUrl && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={manualModelUrl}
              onChange={(e) => setManualModelUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/.../ring.glb or /api/uploads/..."
              className="min-w-60 flex-1"
            />
            <button
              type="button"
              onClick={() => {
                onChangeModel3dUrl(manualModelUrl.trim());
                setShowModelUrl(false);
              }}
              className={btnCls("primary", "h-9 px-3 text-xs")}
            >
              Apply URL
            </button>
          </div>
        )}
      </div>

      {error && <p className="text-xs font-medium text-kumkum">{error}</p>}
    </div>
  );
}
