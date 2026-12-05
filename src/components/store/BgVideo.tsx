"use client";

import { useEffect, useRef, useState } from "react";
import { videoBySrc } from "@/lib/media-library";
import { cn } from "@/lib/cn";

/**
 * Silent looping background video layered over its poster image (rendered by the parent,
 * so the photo stays the fast first paint). Loads only after the page has finished
 * loading, never for reduced-motion or data-saver visitors, uses the lighter phone file
 * on small screens and pauses while off-screen or inactive.
 */
export function BgVideo({ src, active = true, className }: { src: string; active?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLSpanElement>(null);
  // Below-the-fold videos download only when scrolled near.
  const [near, setNear] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  // Hero slides: a video downloads only once its slide has been shown.
  const [wanted, setWanted] = useState(active);
  useEffect(() => {
    if (active) setWanted(true);
  }, [active]);

  // Decide whether (and which file) to load, once the page has settled.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!wanted || !near) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const lib = videoBySrc(src);
    const pick = () => setFile(lib?.srcMobile && window.matchMedia("(max-width: 767px)").matches ? lib.srcMobile : src);
    if (document.readyState === "complete") {
      const id = setTimeout(pick, 300);
      return () => clearTimeout(id);
    }
    window.addEventListener("load", pick, { once: true });
    return () => window.removeEventListener("load", pick);
  }, [src, wanted, near]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, [file]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !file) return;
    if (active && visible) el.play().catch(() => {});
    else el.pause();
  }, [active, visible, file]);

  if (!file) return <span ref={box} aria-hidden className="pointer-events-none absolute inset-0" />;
  return (
    <video
      ref={ref}
      src={file}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
      className={cn("pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-1000", playing ? "opacity-100" : "opacity-0", className)}
    />
  );
}
