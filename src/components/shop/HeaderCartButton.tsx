"use client";

import { ShoppingBag } from "lucide-react";
import { CartBadge } from "./CartBadge";
import { openCartDrawer } from "./events";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function HeaderCartButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={openCartDrawer}
      aria-label={label}
      className={cn("relative grid size-11 place-items-center transition hover:text-kumkum", FOCUS_RING)}
    >
      <ShoppingBag className="size-5" strokeWidth={1.5} aria-hidden />
      <CartBadge />
    </button>
  );
}
