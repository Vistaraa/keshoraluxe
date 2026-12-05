"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { hydrateWishlistOnce, readWishlist, WISHLIST_EVENT } from "./events";

/** Live wishlist count badge backed by local storage + PostgreSQL `/api/wishlist`. */
export function WishlistBadge({ className }: { className?: string }) {
  const [count, setCount] = useState(0);
  const [pulse, setPulse] = useState(0);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => {
      const next = readWishlist().length;
      if (prevRef.current !== null && next > prevRef.current) setPulse((p) => p + 1);
      prevRef.current = next;
      setCount(next);
    };
    sync();
    void hydrateWishlistOnce();
    window.addEventListener(WISHLIST_EVENT, sync);
    return () => window.removeEventListener(WISHLIST_EVENT, sync);
  }, []);

  if (!count) return null;
  return (
    <span
      key={pulse}
      aria-label={`${count}`}
      className={cn(
        "absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-maroon px-1 text-[10px] leading-none font-bold text-gold-100 tabular-nums",
        pulse > 0 && "animate-[var(--animate-badge-pop)]",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
