"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { toast } from "@/components/shop/events";

export function DropHintButton({
  name,
  sku,
  label,
  copiedLabel,
}: {
  name: string;
  sku: string;
  label: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    const text = `${name} (${sku}) — Keshora Luxe`;
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text, url });
        return;
      } catch {
        /* fallback to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      toast({ message: copiedLabel });
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast({ kind: "error", message: url });
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      className={cn(
        "inline-flex min-h-10 items-center gap-2 border border-gold/65 bg-ivory px-4 font-heading text-[11px] tracking-[0.14em] text-maroon uppercase transition hover:border-gold hover:bg-sandal/60",
        FOCUS_RING,
      )}
    >
      {copied ? <Check className="size-3.5 text-emerald" aria-hidden /> : <Share2 className="size-3.5 text-gold-text" aria-hidden />}
      {label}
    </button>
  );
}
