"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { ChevronLeft, ChevronRight, Film, LayoutGrid, Maximize2, Rotate3d, Square, X, ZoomIn, ZoomOut } from "lucide-react";
import { ArchFrame, CornerFlourish } from "@/components/royal";
import { Spin360Stage } from "@/components/store/Spin360Stage";
import { cn } from "@/lib/cn";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { FOCUS_RING } from "@/lib/design-tokens";
import { NoPhoto } from "./NoPhoto";

export function ProductGallery({
  images,
  videos: videosProp,
  videoUrl,
  spinFrames = [],
  model3dUrl,
  metalColour = "YELLOW",
  name,
  zoomHint,
  imageLabel,
  videoLabel = "Piece video",
  spinLabel = "360° Spin",
  spinHint = "Drag horizontally to rotate",
  zoomLabel = "Enlarge image",
  closeLabel = "Close preview",
}: {
  images: { url: string; alt: string | null }[];
  videos?: string[];
  videoUrl?: string | null;
  spinFrames?: string[];
  model3dUrl?: string | null;
  metalColour?: string;
  name: string;
  zoomHint: string;
  /** e.g. "Image {n}" already formatted per index by the caller */
  imageLabel: string[];
  videoLabel?: string;
  spinLabel?: string;
  spinHint?: string;
  zoomLabel?: string;
  closeLabel?: string;
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const [lightboxClosing, setLightboxClosing] = useState(false);
  const [modalZoom, setModalZoom] = useState(false);
  const [desktopMode, setDesktopMode] = useState<"grid" | "stage">("grid");
  const touchStartX = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const videos = videosProp?.length ? videosProp : videoUrl ? [videoUrl] : [];
  const spinSource = spinFrames.length >= 2 ? spinFrames : images.length >= 2 ? images.map((i) => i.url) : [];
  const hasMultiSpin = spinSource.length >= 2;
  const hasStudioSpin = Boolean(model3dUrl || hasMultiSpin || videos[0] || images[0]?.url);
  const spinSlideIdx = hasStudioSpin ? images.length + videos.length : -1;
  const totalSlides = images.length + videos.length + (hasStudioSpin ? 1 : 0);
  const isSpinActive = hasStudioSpin && active === spinSlideIdx;
  const activeVideoIndex = !isSpinActive && active >= images.length ? active - images.length : -1;
  const activeVideoUrl = activeVideoIndex >= 0 ? videos[activeVideoIndex] : undefined;
  const isVideoActive = Boolean(activeVideoUrl);
  const current = !isVideoActive && !isSpinActive ? (images[active] ?? images[0]) : undefined;

  const closeLightbox = useCallback(() => {
    if (!lightbox || lightboxClosing) return;
    setLightboxClosing(true);
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setLightbox(false);
      setLightboxClosing(false);
    }, 200);
  }, [lightbox, lightboxClosing]);

  const step = useCallback(
    (delta: number) => {
      if (totalSlides < 2) return;
      setActive((a) => (a + delta + totalSlides) % totalSlides);
    },
    [totalSlides],
  );

  useEffect(() => {
    return () => clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    if (!lightbox) {
      setModalZoom(false);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => closeBtnRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, closeLightbox, step]);

  if (!current && !isVideoActive && !isSpinActive)
    return (
      <div className="bg-jaali relative border border-gold/60 bg-ivory-dark/85 p-3 shadow-[var(--shadow-float)] sm:p-5">
        <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
        <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-10 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-10 rotate-90 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-10 rotate-180 text-gold" />
        <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-10 -rotate-90 text-gold" />
        <ArchFrame className="aspect-[4/5] w-full">
          <NoPhoto />
        </ArchFrame>
      </div>
    );

  const spinVideo = spinFrames.length < 2 ? videos[0] : undefined;

  return (
    <>
      <div className="lg:sticky lg:top-[8.75rem]">
        {/* Desktop view switch: 2-Up Editorial Grid (default) vs Heritage Single Stage */}
        <div className="mb-3 hidden items-center justify-between gap-2 lg:flex">
          <span className="font-heading text-[10px] tracking-[0.18em] text-gold-text uppercase">
            {desktopMode === "grid" ? "Editorial Gallery · Inline 360°" : "Heritage Stage"}
          </span>
          <div className="inline-flex border border-gold/45 bg-ivory-dark/70 p-0.5">
            <button
              type="button"
              onClick={() => setDesktopMode("grid")}
              aria-pressed={desktopMode === "grid"}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 font-heading text-[10px] tracking-[0.14em] uppercase transition",
                desktopMode === "grid" ? "bg-maroon text-gold-100" : "text-maroon hover:bg-sandal/50",
                FOCUS_RING,
              )}
            >
              <LayoutGrid className="size-3" aria-hidden /> Grid
            </button>
            <button
              type="button"
              onClick={() => setDesktopMode("stage")}
              aria-pressed={desktopMode === "stage"}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 font-heading text-[10px] tracking-[0.14em] uppercase transition",
                desktopMode === "stage" ? "bg-maroon text-gold-100" : "text-maroon hover:bg-sandal/50",
                FOCUS_RING,
              )}
            >
              <Square className="size-3" aria-hidden /> Stage
            </button>
          </div>
        </div>

        {/* Desktop 2-Column Editorial Grid: Primary Image + Live 360° Tile + Remaining Angles */}
        {desktopMode === "grid" && (
          <div className="hidden gap-3 lg:grid lg:grid-cols-2">
            {images[0] && (
              <div className="bg-jaali group relative border border-gold/55 bg-ivory-dark/80 p-2 shadow-[var(--shadow-card)]">
                <ArchFrame className="aspect-[4/5] w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setActive(0);
                      setLightbox(true);
                    }}
                    aria-label={zoomLabel}
                    className={cn("relative block size-full cursor-zoom-in overflow-hidden", FOCUS_RING)}
                  >
                    <Image
                      src={sizedImageSrc(images[0].url, 1200)}
                      alt={images[0].alt ?? name}
                      fill
                      priority
                      unoptimized={isDirectImageSrc(images[0].url)}
                      sizes="(min-width: 1024px) 26vw, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>
                </ArchFrame>
                <button
                  type="button"
                  onClick={() => {
                    setActive(0);
                    setLightbox(true);
                  }}
                  aria-label={zoomLabel}
                  className={cn(
                    "absolute right-4 bottom-4 z-10 grid size-9 place-items-center rounded-full border border-gold/65 bg-ivory/92 text-maroon shadow transition hover:bg-sandal",
                    FOCUS_RING,
                  )}
                >
                  <Maximize2 className="size-3.5" aria-hidden />
                </button>
              </div>
            )}

            {hasStudioSpin && (
              <div className="bg-jaali relative border border-gold/55 bg-ivory-dark/80 p-2 shadow-[var(--shadow-card)]">
                <ArchFrame className="aspect-[4/5] w-full">
                  <Spin360Stage
                    name={name}
                    model3dUrl={model3dUrl}
                    metalColour={metalColour}
                    frames={spinSource}
                    videoUrl={spinVideo}
                    fallbackImage={images[0]?.url}
                    hint="Drag to explore 360°"
                    spinLabel={spinLabel}
                  />
                </ArchFrame>
              </div>
            )}

            {images.slice(1).map((img, i) => {
              const realIdx = i + 1;
              return (
                <div key={img.url} className="bg-jaali group relative border border-gold/45 bg-ivory-dark/75 p-2 shadow-[var(--shadow-card)]">
                  <div className="relative aspect-[4/5] w-full overflow-hidden border border-gold/25 bg-ivory">
                    <button
                      type="button"
                      onClick={() => {
                        setActive(realIdx);
                        setLightbox(true);
                      }}
                      aria-label={imageLabel[realIdx] ?? zoomLabel}
                      className={cn("relative block size-full cursor-zoom-in overflow-hidden", FOCUS_RING)}
                    >
                      <Image
                        src={sizedImageSrc(img.url, 1200)}
                        alt={img.alt ?? `${name} (${realIdx + 1})`}
                        fill
                        unoptimized={isDirectImageSrc(img.url)}
                        sizes="(min-width: 1024px) 26vw, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </button>
                  </div>
                </div>
              );
            })}

            {videos.map((vUrl) => (
              <div key={vUrl} className="bg-jaali relative border border-gold/45 bg-ivory-dark/75 p-2 shadow-[var(--shadow-card)]">
                <div className="aspect-[4/5] w-full overflow-hidden border border-gold/25 bg-maroon-950">
                  <video
                    src={vUrl}
                    poster={images[0]?.url}
                    controls
                    playsInline
                    muted
                    loop
                    className="size-full object-cover"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

      <div className={cn("flex flex-col-reverse gap-3.5 sm:flex-row", desktopMode === "grid" && "lg:hidden")}>
        {totalSlides > 1 && (
          <ul className="scrollbar-none flex gap-2.5 overflow-x-auto pb-1 sm:max-h-[min(560px,calc(100vh-11.5rem))] sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:pr-0.5 sm:pb-0">
            {images.map((img, i) => (
              <li key={img.url} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={imageLabel[i]}
                  aria-current={i === active}
                  className={cn(
                    "relative block w-16 border p-1 transition sm:w-full",
                    i === active
                      ? "border-gold bg-ivory-dark opacity-100 shadow-sm"
                      : "border-line/70 bg-ivory/60 opacity-65 hover:border-gold/60 hover:opacity-100",
                    FOCUS_RING,
                  )}
                >
                  <ArchFrame className="aspect-[4/5] w-full" tone={i === active ? "gold" : "light"}>
                    <Image
                      src={sizedImageSrc(img.url, 240)}
                      alt=""
                      fill
                      loading={i < 5 ? "eager" : "lazy"}
                      unoptimized={isDirectImageSrc(img.url)}
                      sizes="80px"
                      className="object-cover"
                    />
                  </ArchFrame>
                  {i === active && (
                    <m.span
                      aria-hidden
                      layoutId="pdp-thumb-ring"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="pointer-events-none absolute -inset-px border-2 border-gold shadow-[0_0_12px_rgba(201,162,74,0.45)]"
                    />
                  )}
                </button>
              </li>
            ))}
            {videos.map((vUrl, vi) => {
              const slideIdx = images.length + vi;
              const selected = active === slideIdx;
              return (
                <li key={vUrl} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setActive(slideIdx)}
                    aria-label={videos.length > 1 ? `${videoLabel} ${vi + 1}` : videoLabel}
                    aria-current={selected}
                    className={cn(
                      "relative block w-16 border p-1 transition sm:w-20",
                      selected
                        ? "border-gold bg-ivory-dark opacity-100 shadow-sm"
                        : "border-line/70 bg-ivory/60 opacity-75 hover:border-gold/60 hover:opacity-100",
                      FOCUS_RING,
                    )}
                  >
                    <ArchFrame className="grid aspect-[4/5] w-full place-items-center bg-maroon text-gold-200" tone={selected ? "gold" : "light"}>
                      <div className="flex flex-col items-center gap-1 text-center">
                        <Film className="size-5" aria-hidden />
                        <span className="font-heading text-[8px] tracking-widest uppercase">
                          {videos.length > 1 ? `Video ${vi + 1}` : "Video"}
                        </span>
                      </div>
                    </ArchFrame>
                    {selected && (
                      <m.span
                        aria-hidden
                        layoutId="pdp-thumb-ring"
                        transition={{ type: "spring", stiffness: 360, damping: 30 }}
                        className="pointer-events-none absolute -inset-px border-2 border-gold shadow-[0_0_12px_rgba(201,162,74,0.45)]"
                      />
                    )}
                  </button>
                </li>
              );
            })}
            {hasStudioSpin && (
              <li className="shrink-0">
                <button
                  type="button"
                  onClick={() => setActive(spinSlideIdx)}
                  aria-label={spinLabel}
                  aria-current={isSpinActive}
                  className={cn(
                    "relative block w-16 border p-1 transition sm:w-20",
                    isSpinActive
                      ? "border-gold bg-ivory-dark opacity-100 shadow-sm"
                      : "border-line/70 bg-ivory/60 opacity-75 hover:border-gold/60 hover:opacity-100",
                    FOCUS_RING,
                  )}
                >
                  <ArchFrame className="grid aspect-[4/5] w-full place-items-center bg-maroon-950 text-gold-200" tone={isSpinActive ? "gold" : "light"}>
                    <div className="flex flex-col items-center gap-1 text-center">
                      <Rotate3d className="size-5" aria-hidden />
                      <span className="font-heading text-[8px] tracking-widest uppercase">360°</span>
                    </div>
                  </ArchFrame>
                  {isSpinActive && (
                    <m.span
                      aria-hidden
                      layoutId="pdp-thumb-ring"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="pointer-events-none absolute -inset-px border-2 border-gold shadow-[0_0_12px_rgba(201,162,74,0.45)]"
                    />
                  )}
                </button>
              </li>
            )}
          </ul>
        )}

        <div className="min-w-0 flex-1">
          <div className="group/stage bg-jaali relative mx-auto max-w-[540px] border border-gold/65 bg-ivory-dark/90 p-3 shadow-[var(--shadow-float)] sm:p-4 lg:max-w-none">
            <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
            <CornerFlourish className="pointer-events-none absolute -top-px -left-px z-10 size-10 text-gold sm:size-12" />
            <CornerFlourish className="pointer-events-none absolute -top-px -right-px z-10 size-10 rotate-90 text-gold sm:size-12" />
            <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px z-10 size-10 rotate-180 text-gold sm:size-12" />
            <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px z-10 size-10 -rotate-90 text-gold sm:size-12" />

            <div
              className="relative"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null || images.length < 2) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
              }}
            >
              <ArchFrame className="aspect-[4/5] w-full">
                {isSpinActive ? (
                  <Spin360Stage
                    name={name}
                    model3dUrl={model3dUrl}
                    metalColour={metalColour}
                    frames={spinSource}
                    videoUrl={spinVideo}
                    fallbackImage={images[0]?.url}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    hint={spinHint}
                    spinLabel={spinLabel}
                  />
                ) : isVideoActive && activeVideoUrl ? (
                  <video
                    key={activeVideoUrl}
                    src={activeVideoUrl}
                    poster={images[0]?.url}
                    controls
                    playsInline
                    autoPlay
                    muted
                    loop
                    className="size-full bg-maroon-950 object-cover"
                  />
                ) : current ? (
                  <div
                    className="absolute inset-0 cursor-zoom-in"
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
                    }}
                    onMouseLeave={() => setZoom(null)}
                    onClick={() => setLightbox(true)}
                  >
                    <AnimatePresence mode="wait">
                      <m.div
                        key={current.url}
                        initial={{ opacity: 0.45, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0.45 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0"
                      >
                        <Image
                          src={sizedImageSrc(current.url, 1200)}
                          alt={current.alt ?? name}
                          fill
                          priority={active === 0}
                          unoptimized={isDirectImageSrc(current.url)}
                          sizes="(min-width: 1024px) 50vw, 100vw"
                          style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
                          className={cn("object-cover transition-transform duration-300", zoom && "scale-[2]")}
                        />
                      </m.div>
                    </AnimatePresence>
                    {zoom && (
                      <span
                        aria-hidden
                        style={{ left: `${zoom.x}%`, top: `${zoom.y}%` }}
                        className="pointer-events-none absolute hidden size-28 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-200/90 shadow-[0_0_24px_rgba(230,195,106,0.45)] ring-1 ring-maroon-950/30 lg:block"
                      />
                    )}
                  </div>
                ) : null}
              </ArchFrame>

              {!isVideoActive && !isSpinActive && (
                <button
                  type="button"
                  onClick={() => setLightbox(true)}
                  aria-label={zoomLabel}
                  className={cn(
                    "absolute right-3 bottom-3 z-20 grid size-11 place-items-center rounded-full border border-gold/65 bg-ivory/95 text-maroon shadow-md transition hover:border-gold hover:bg-sandal",
                    FOCUS_RING,
                  )}
                >
                  <Maximize2 className="size-4" aria-hidden />
                </button>
              )}

              {totalSlides > 1 && (
                <>
                  <span className="pointer-events-none absolute bottom-3 left-3 z-20 border border-gold/55 bg-maroon-950/75 px-2.5 py-0.5 font-heading text-[10px] tracking-[0.16em] text-gold-100 tabular-nums backdrop-blur-xs">
                    {active + 1} / {totalSlides}
                  </span>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous image"
                    className={cn(
                      "absolute top-1/2 left-2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-gold/55 bg-ivory/90 text-maroon shadow transition hover:bg-sandal sm:opacity-0 sm:group-hover/stage:opacity-100 sm:focus-visible:opacity-100",
                      FOCUS_RING,
                    )}
                  >
                    <ChevronLeft className="size-5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next image"
                    className={cn(
                      "absolute top-1/2 right-2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-gold/55 bg-ivory/90 text-maroon shadow transition hover:bg-sandal sm:opacity-0 sm:group-hover/stage:opacity-100 sm:focus-visible:opacity-100",
                      FOCUS_RING,
                    )}
                  >
                    <ChevronRight className="size-5" aria-hidden />
                  </button>
                </>
              )}
            </div>

            <p className="relative mt-3.5 flex items-center justify-center gap-2 font-heading text-[10px] tracking-[0.18em] text-gold-text uppercase">
              <span aria-hidden className="size-1 rotate-45 bg-gold" />
              {isSpinActive ? spinHint : zoomHint}
              <span aria-hidden className="size-1 rotate-45 bg-gold" />
            </p>
          </div>
        </div>
      </div>
      </div>

      {lightbox &&
        current &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={name}
            onClick={closeLightbox}
            className={cn(
              "fixed inset-0 z-[110] flex flex-col bg-maroon-950/92 p-4 backdrop-blur-sm sm:p-6",
              lightboxClosing ? "animate-[var(--animate-modal-out)]" : "animate-[var(--animate-modal-in)]",
            )}
          >
          <div className="flex items-center justify-between gap-4 text-ivory" onClick={(e) => e.stopPropagation()}>
            <p className="truncate font-display text-lg font-semibold text-gold-100 sm:text-xl">{name}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalZoom((z) => !z)}
                aria-pressed={modalZoom}
                aria-label={zoomLabel}
                className={cn("grid size-11 place-items-center rounded-full border border-gold/45 text-gold-200 transition hover:bg-white/10", FOCUS_RING)}
              >
                {modalZoom ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
              </button>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeLightbox}
                aria-label={closeLabel}
                className={cn("grid size-11 place-items-center rounded-full border border-gold/45 text-gold-200 transition hover:bg-white/10", FOCUS_RING)}
              >
                <X className="size-5" aria-hidden />
              </button>
            </div>
          </div>

          <div
            className="relative my-4 flex-1 overflow-auto"
            onClick={(e) => {
              e.stopPropagation();
              setModalZoom((z) => !z);
            }}
          >
            <div className={cn("relative mx-auto flex h-full w-full items-center justify-center", modalZoom && "min-h-[140%] min-w-[140%]")}>
              <Image
                src={sizedImageSrc(current.url, 1600)}
                alt={current.alt ?? name}
                fill
                unoptimized={isDirectImageSrc(current.url)}
                sizes="100vw"
                className={cn("object-contain transition-transform duration-300", modalZoom ? "cursor-zoom-out scale-150" : "cursor-zoom-in")}
              />
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex items-center justify-center gap-4 text-gold-200" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setActive((a) => (a - 1 + images.length) % images.length)}
                aria-label="Previous image"
                className={cn("grid size-11 place-items-center rounded-full border border-gold/45 hover:bg-white/10", FOCUS_RING)}
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <span className="font-heading text-xs tracking-[0.2em] tabular-nums">
                {active + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setActive((a) => (a + 1) % images.length)}
                aria-label="Next image"
                className={cn("grid size-11 place-items-center rounded-full border border-gold/45 hover:bg-white/10", FOCUS_RING)}
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          )}
        </div>,
          document.body,
        )}
    </>
  );
}
