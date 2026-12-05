"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CART_EVENT } from "./events";

/** Live cart count for the header & mobile bottom nav. Fetched on the client so store pages stay cached. */
export function CartBadge({ className }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);
  const [pulse, setPulse] = useState(0);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    let alive = true;
    const sync = () =>
      fetch("/api/cart/summary", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { count: number }) => {
          if (!alive) return;
          prevRef.current = d.count;
          setCount(d.count);
        })
        .catch(() => {});
    void sync();
    const onCart = (e: Event) => {
      const next = (e as CustomEvent<{ count: number }>).detail.count;
      if (prevRef.current !== null && next > prevRef.current) setPulse((p) => p + 1);
      prevRef.current = next;
      setCount(next);
    };
    const onFocus = () => void sync();
    window.addEventListener(CART_EVENT, onCart);
    window.addEventListener("focus", onFocus);
    return () => {
      alive = false;
      window.removeEventListener(CART_EVENT, onCart);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  if (!count) return null;
  return (
    <span
      key={pulse}
      aria-label={`${count}`}
      className={cn(
        "absolute top-1 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-kumkum px-1 text-[10px] leading-none font-bold text-ivory tabular-nums",
        pulse > 0 && "animate-[var(--animate-badge-pop)]",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
