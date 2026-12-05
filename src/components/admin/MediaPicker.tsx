"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, Film, Images, X } from "lucide-react";
import { MEDIA_GROUPS, MEDIA_LIBRARY, MEDIA_VIDEOS } from "@/lib/media-library";
import { cn } from "@/lib/cn";
import { Input, btnCls } from "./ui";

/** Modal grid of the built-in photo library. */
export function LibraryDialog({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (src: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [group, setGroup] = useState("all");
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const shown = group === "all" ? MEDIA_LIBRARY : MEDIA_LIBRARY.filter((m) => m.group === group);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(960px,calc(100vw-2rem))] border border-gold/60 bg-[#fffdf8] p-0 shadow-2xl backdrop:bg-maroon-950/65"
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-gold/35 bg-[#fffdf8] px-5 py-4">
        <h2 className="mr-auto font-heading text-lg font-semibold tracking-wider text-maroon uppercase">Photo library</h2>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className="h-9 border border-gold/45 bg-ivory px-2.5 text-sm text-ink">
          <option value="all">All ({MEDIA_LIBRARY.length})</option>
          {Object.entries(MEDIA_GROUPS).map(([k, v]) => (
            <option key={k} value={k}>
              {v} ({MEDIA_LIBRARY.filter((m) => m.group === k).length})
            </option>
          ))}
        </select>
        <button type="button" onClick={onClose} className="grid size-9 place-items-center border border-transparent text-maroon hover:border-gold/40 hover:bg-sandal" aria-label="Close">
          <X className="size-5" />
        </button>
      </div>
      <ul className="grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto p-5 sm:grid-cols-4">
        {shown.map((m) => (
          <li key={m.src}>
            <button
              type="button"
              onClick={() => {
                onPick(m.src);
                onClose();
              }}
              className="group block w-full overflow-hidden border border-gold/35 bg-white text-left transition hover:border-maroon focus-visible:ring-2 focus-visible:ring-gold"
            >
              <span className="relative block aspect-[4/5] bg-ivory">
                {open && <Image src={m.src} alt="" fill sizes="220px" className="object-cover transition group-hover:scale-105" />}
              </span>
              <span className="block truncate px-2.5 py-1.5 text-xs font-medium text-maroon">{m.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="border-t border-gold/30 bg-ivory/60 px-5 py-3 text-[11px] text-ink-soft">
        Free-licence photos from Pexels, for banners and pages. Product photos should always be your own pieces.
      </p>
    </dialog>
  );
}

export function LibraryButton({ onPick, className }: { onPick: (src: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(btnCls("outline", "btn-rajshahi--sm min-h-9 px-3.5 text-[11px] sm:min-h-9"), className)}
      >
        <Images className="size-3.5 shrink-0" aria-hidden />
        <span>Choose from library</span>
      </button>
      <LibraryDialog open={open} onClose={() => setOpen(false)} onPick={onPick} />
    </>
  );
}

/** Pick a library video or paste a Cloudinary video link. "" = no video. */
export function VideoPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const custom = value !== "" && !MEDIA_VIDEOS.some((v) => v.src === value);
  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <li>
          <button
            type="button"
            onClick={() => onChange("")}
            className={cn(
              "flex aspect-video w-full flex-col items-center justify-center gap-1 border text-xs transition",
              value === ""
                ? "border-maroon bg-ivory font-semibold text-maroon ring-2 ring-gold/40"
                : "border-gold/40 bg-ivory/60 text-ink-soft hover:border-maroon hover:text-maroon",
            )}
          >
            <X className="size-4" aria-hidden /> No video
          </button>
        </li>
        {MEDIA_VIDEOS.map((v) => (
          <li key={v.src}>
            <button
              type="button"
              onClick={() => onChange(v.src)}
              title={v.label}
              className={cn(
                "relative block aspect-video w-full overflow-hidden border transition",
                value === v.src ? "border-maroon ring-2 ring-gold/50" : "border-gold/40 hover:border-maroon",
              )}
            >
              <Image src={v.poster} alt="" fill sizes="160px" className="object-cover" />
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-maroon-950/75 px-2 py-1 text-[10px] text-gold-100">
                {value === v.src ? <Check className="size-3 shrink-0 text-gold-300" aria-hidden /> : <Film className="size-3 shrink-0" aria-hidden />}
                <span className="truncate">{v.label}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={custom ? value : ""}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="…or paste a Cloudinary video link (https://res.cloudinary.com/…/video/upload/….mp4)"
          className="flex-1 text-xs"
        />
        {custom && (
          <button
            type="button"
            onClick={() => onChange("")}
            className={btnCls("danger", "min-h-9 px-3 text-[11px] sm:min-h-9")}
          >
            <X className="size-3.5" aria-hidden /> Clear
          </button>
        )}
      </div>
    </div>
  );
}
