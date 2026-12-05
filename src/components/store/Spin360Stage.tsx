"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Mouse, Pause, Play, Rotate3d } from "lucide-react";
import { Model3dViewer } from "@/components/store/Model3dViewer";
import { cn } from "@/lib/cn";
import { isDirectImageSrc, sizedImageSrc, type UploadImageWidth } from "@/lib/images";
import { FOCUS_RING } from "@/lib/design-tokens";

export interface Spin360StageProps {
  name: string;
  model3dUrl?: string | null;
  metalColour?: string;
  frames?: string[];
  videoUrl?: string | null;
  fallbackImage?: string | null;
  imageWidth?: UploadImageWidth;
  sizes?: string;
  compact?: boolean;
  hint?: string;
  spinLabel?: string;
  showSlider?: boolean;
}

/**
 * Unified 360° studio stage supporting WebGL `.glb` 3D scenes, preloaded image sequences
 * (zero-flicker drag), scrubbable MP4 turntable videos, and a single-image 3D Y-axis studio fallback.
 */
export function Spin360Stage({
  name,
  model3dUrl,
  metalColour = "YELLOW",
  frames = [],
  videoUrl,
  fallbackImage,
  imageWidth = 1200,
  sizes = "(min-width: 1024px) 28vw, 100vw",
  compact = false,
  hint = "Drag to explore 360°",
  spinLabel = "360° angle",
  showSlider = true,
}: Spin360StageProps) {
  const hasMultiFrames = !model3dUrl && frames.length >= 2;
  const hasTurntableVideo = !model3dUrl && !hasMultiFrames && Boolean(videoUrl);

  const [frameIdx, setFrameIdx] = useState(0);
  const [loadedCount, setLoadedCount] = useState(hasMultiFrames ? 1 : 0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [videoAngle, setVideoAngle] = useState(0);
  const [studioYaw, setStudioYaw] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const dragRef = useRef<{ x: number; idx: number; time: number; yaw: number } | null>(null);

  // Preload every 360° sequence frame into the browser image cache so dragging never flickers.
  useEffect(() => {
    if (!hasMultiFrames || typeof window === "undefined") return;
    let cancelled = false;
    let done = 0;
    setLoadedCount(0);
    for (const url of frames) {
      const img = new window.Image();
      const mark = () => {
        done += 1;
        if (!cancelled) setLoadedCount(done);
      };
      img.onload = mark;
      img.onerror = mark;
      img.src = sizedImageSrc(url, imageWidth);
    }
    return () => {
      cancelled = true;
    };
  }, [frames, hasMultiFrames, imageWidth]);

  // Auto-spin timer for multi-frame sequence or turntable video playback.
  useEffect(() => {
    if (!autoSpin) return;
    if (hasTurntableVideo) {
      const vid = videoRef.current;
      if (vid) vid.play().catch(() => {});
      return () => {
        if (vid) vid.pause();
      };
    }
    if (hasMultiFrames) {
      const id = window.setInterval(() => {
        setFrameIdx((prev) => (prev + 1) % frames.length);
      }, 115);
      return () => window.clearInterval(id);
    }
    let dir = 1;
    const id = window.setInterval(() => {
      setStudioYaw((y) => {
        const next = y + dir * 2;
        if (next >= 22) dir = -1;
        if (next <= -22) dir = 1;
        return next;
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [autoSpin, frames.length, hasMultiFrames, hasTurntableVideo]);

  const handlePointerDown = (clientX: number) => {
    setAutoSpin(false);
    const vid = videoRef.current;
    if (vid && !vid.paused) vid.pause();
    dragRef.current = {
      x: clientX,
      idx: frameIdx,
      time: vid?.currentTime ?? 0,
      yaw: studioYaw,
    };
  };

  const handlePointerMove = (clientX: number) => {
    const start = dragRef.current;
    if (!start) return;
    const dx = clientX - start.x;

    if (hasMultiFrames) {
      const len = frames.length;
      const step = Math.round(dx / (compact ? 16 : 20));
      setFrameIdx((((start.idx + step) % len) + len) % len);
      return;
    }

    if (hasTurntableVideo) {
      const vid = videoRef.current;
      const duration = vid?.duration;
      if (vid && duration && Number.isFinite(duration) && duration > 0) {
        const deltaSec = (dx / 240) * duration;
        const target = (((start.time + deltaSec) % duration) + duration) % duration;
        vid.currentTime = target;
        setVideoAngle(Math.round((target / duration) * 360));
      }
      return;
    }

    setStudioYaw(Math.max(-28, Math.min(28, start.yaw + dx * 0.25)));
  };

  const handlePointerEnd = () => {
    dragRef.current = null;
  };

  const currentUrl = hasMultiFrames ? (frames[frameIdx] ?? frames[0]) : fallbackImage;
  const angleDeg = hasMultiFrames
    ? Math.round(((frameIdx + 1) / frames.length) * 360)
    : hasTurntableVideo
      ? videoAngle
      : Math.round(((studioYaw + 28) / 56) * 360);

  if (model3dUrl) {
    return <Model3dViewer url={model3dUrl} name={name} initialMetalColour={metalColour} compact={compact} />;
  }

  return (
    <div
      className="relative size-full cursor-ew-resize overflow-hidden bg-ivory select-none"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        handlePointerDown(e.clientX);
      }}
      onPointerMove={(e) => handlePointerMove(e.clientX)}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
    >
      {hasTurntableVideo && videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={fallbackImage ?? undefined}
          muted
          playsInline
          loop
          preload="auto"
          onTimeUpdate={(e) => {
            const d = e.currentTarget.duration;
            if (d > 0) setVideoAngle(Math.round((e.currentTarget.currentTime / d) * 360));
          }}
          className="pointer-events-none size-full object-cover"
        />
      ) : hasMultiFrames ? (
        <div className="relative size-full">
          {/* Render pre-cached frames cleanly with instant opacity swap (zero flicker). */}
          <Image
            src={sizedImageSrc(currentUrl ?? "", imageWidth)}
            alt={`${name} — 360° frame ${frameIdx + 1}`}
            fill
            priority
            unoptimized={isDirectImageSrc(currentUrl ?? "")}
            sizes={sizes}
            className="pointer-events-none object-cover"
          />
        </div>
      ) : currentUrl ? (
        <div
          className="relative size-full transition-transform duration-100 ease-out"
          style={{
            transform: `perspective(820px) rotateY(${studioYaw}deg) scale(${studioYaw !== 0 ? 1.05 : 1})`,
          }}
        >
          <Image
            src={sizedImageSrc(currentUrl, imageWidth)}
            alt={`${name} — 360°`}
            fill
            unoptimized={isDirectImageSrc(currentUrl)}
            sizes={sizes}
            className="pointer-events-none object-cover"
          />
        </div>
      ) : null}

      {/* Top-left auto-rotate toggle & preload progress */}
      <div
        className="pointer-events-auto absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          aria-pressed={autoSpin}
          aria-label={autoSpin ? "Pause 360° spin" : "Auto-rotate 360°"}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-full border border-gold/60 bg-ivory/92 px-2.5 font-heading text-[9px] font-semibold tracking-[0.12em] text-maroon uppercase shadow-sm backdrop-blur-xs transition hover:bg-sandal",
            FOCUS_RING,
          )}
        >
          {autoSpin ? <Pause className="size-3" aria-hidden /> : <Play className="size-3" aria-hidden />}
          <span>{autoSpin ? "Pause" : "Spin"}</span>
        </button>

        {hasMultiFrames && loadedCount < frames.length && (
          <span className="rounded-full border border-gold/50 bg-maroon-950/80 px-2 py-0.5 font-heading text-[9px] tracking-wider text-gold-100 uppercase tabular-nums">
            {loadedCount}/{frames.length}
          </span>
        )}
      </div>

      {/* Diamond-Forest-style bottom-center Drag to explore 360° medallion + sequence slider */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-1.5">
        <div
          className={cn(
            "inline-flex flex-col items-center gap-1 rounded-2xl border border-gold/50 bg-ivory/92 text-maroon shadow-[var(--shadow-card)] backdrop-blur-xs",
            compact ? "px-2.5 py-1.5" : "px-3.5 py-2",
          )}
        >
          <span
            className={cn(
              "relative grid place-items-center rounded-full border border-gold/60 bg-sandal/60 text-maroon",
              compact ? "size-5" : "size-7",
            )}
          >
            <Mouse className={compact ? "size-3" : "size-3.5"} aria-hidden />
          </span>
          <span className="font-heading text-[9px] font-semibold tracking-[0.12em] uppercase sm:text-[10px]">{hint}</span>
        </div>

        {showSlider && hasMultiFrames && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="pointer-events-auto flex w-full max-w-[230px] items-center gap-2 border border-gold/50 bg-maroon-950/85 px-2.5 py-1 text-gold-100 backdrop-blur-xs"
          >
            <Rotate3d className="size-3.5 shrink-0 text-gold-300" aria-hidden />
            <input
              type="range"
              min={0}
              max={frames.length - 1}
              value={frameIdx}
              onChange={(e) => {
                setAutoSpin(false);
                setFrameIdx(Number(e.target.value));
              }}
              aria-label={spinLabel}
              className="h-1 flex-1 cursor-pointer accent-gold"
            />
            <span className="font-heading text-[9px] tracking-wider uppercase tabular-nums">{angleDeg}°</span>
          </div>
        )}
      </div>
    </div>
  );
}
