"use client";

import { useState } from "react";
import { Eye, Pencil } from "lucide-react";
import { Markdown, findPlaceholders } from "@/lib/markdown";
import { cn } from "@/lib/cn";
import { inputCls } from "./ui";

/** Textarea with live preview and a count of [[placeholders]] still to fill. */
export function MarkdownField({ name, defaultValue, lang, rows = 16 }: { name: string; defaultValue: string; lang?: string; rows?: number }) {
  const [value, setValue] = useState(defaultValue);
  const [preview, setPreview] = useState(false);
  const holes = findPlaceholders(value);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="text-ink-soft">
          # Heading · **bold** · - list · [link](/page) · | table | — {holes.length > 0 && <span className="font-semibold text-gold-800">{holes.length} placeholder(s) to fill</span>}
        </span>
        <button type="button" onClick={() => setPreview(!preview)} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-maroon hover:border-gold">
          {preview ? <Pencil className="size-3" /> : <Eye className="size-3" />} {preview ? "Edit" : "Preview"}
        </button>
      </div>
      <textarea name={name} value={value} onChange={(e) => setValue(e.target.value)} lang={lang} rows={rows} className={cn(inputCls, "h-auto py-2 font-mono text-[13px] leading-relaxed", preview && "hidden")} />
      {preview && (
        <div className="max-h-[32rem] overflow-y-auto rounded-md border border-line bg-ivory p-5">
          <Markdown source={value} />
        </div>
      )}
    </div>
  );
}
