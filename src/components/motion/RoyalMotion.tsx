"use client";

import { useEffect, useRef, useState } from "react";
import {
  animate,
  m,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { Mandala } from "@/components/royal";
import { cn } from "@/lib/cn";

/** Counts up ASCII numbers in stat values (e.g. "100%", "40+", "22K") smoothly on viewport entry. */
export function AnimatedStat({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const reduce = useReducedMotion();
  const match = value.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const parsed = value.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!inView || reduce || !parsed) return;
    const [, prefix, numStr, suffix] = parsed;
    const target = Number(numStr);
    const decimals = numStr.includes(".") ? numStr.split(".")[1].length : 0;
    const controls = animate(0, target, {
      duration: 1.25,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        const formatted = decimals > 0 ? latest.toFixed(decimals) : String(Math.round(latest));
        setDisplay(`${prefix}${formatted}${suffix}`);
      },
      onComplete: () => setDisplay(value),
    });
    return () => controls.stop();
  }, [inView, reduce, value]);

  return (
    <m.span
      ref={ref}
      initial={reduce || !match ? false : { opacity: 0, y: 8 }}
      animate={inView ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={cn("tabular-nums", className)}
    >
      {display}
    </m.span>
  );
}

/** Pointer-reactive 3D tilt container with subtle champagne specular light tracking. */
export function RoyalTiltCard({
  children,
  className,
  tilt = 4.5,
  shine = true,
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: number;
  shine?: boolean;
}) {
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 220, damping: 24 });
  const ry = useSpring(0, { stiffness: 220, damping: 24 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const gOpacity = useSpring(0, { stiffness: 180, damping: 24 });
  const glint = useMotionTemplate`radial-gradient(240px circle at ${gx}% ${gy}%, rgba(255, 243, 204, 0.28), transparent 72%)`;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    rx.set((0.5 - py) * tilt * 2);
    ry.set((px - 0.5) * tilt * 2);
    gx.set(px * 100);
    gy.set(py * 100);
    gOpacity.set(1);
  };

  const onLeave = () => {
    rx.set(0);
    ry.set(0);
    gOpacity.set(0);
  };

  return (
    <div style={{ perspective: "900px" }} className={cn("h-full", className)}>
      <m.div
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative h-full will-change-transform"
      >
        {children}
        {shine && !reduce && (
          <m.span
            aria-hidden
            style={{ background: glint, opacity: gOpacity }}
            className="pointer-events-none absolute inset-0 z-20"
          />
        )}
      </m.div>
    </div>
  );
}

/** Scroll-scrubbed rotating Mandala accent layered smoothly behind showcase sections. */
export function ScrollScrubMandala({
  className,
  reverse = false,
  spin = true,
}: {
  className?: string;
  reverse?: boolean;
  spin?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const rotate = useTransform(scrollYProgress, [0, 1], reverse ? [42, -42] : [-42, 42]);

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none", className)}>
      <m.div style={reduce ? undefined : { rotate }} className="size-full">
        <Mandala spin={spin} className="size-full" />
      </m.div>
    </div>
  );
}

const MOTE_SEEDS = [
  { x: 10, d: 7.4, delay: 0.2, s: 4 },
  { x: 19, d: 9.2, delay: 1.4, s: 3 },
  { x: 28, d: 6.8, delay: 0.7, s: 5 },
  { x: 37, d: 8.6, delay: 2.1, s: 3 },
  { x: 46, d: 7.9, delay: 0.9, s: 4 },
  { x: 56, d: 9.5, delay: 1.8, s: 3 },
  { x: 65, d: 7.2, delay: 0.4, s: 5 },
  { x: 74, d: 8.4, delay: 2.5, s: 3 },
  { x: 83, d: 6.9, delay: 1.1, s: 4 },
  { x: 91, d: 9.1, delay: 0.5, s: 3 },
] as const;

/** Lightweight floating champagne-gold dust motes that pause automatically when off-screen. */
export function RoyalAmbientMotes({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.05 });
  const reduce = useReducedMotion();

  if (reduce) return null;

  return (
    <div ref={ref} aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {inView &&
        MOTE_SEEDS.map((mote, i) => (
          <m.span
            key={i}
            initial={{ y: "105%", opacity: 0, rotate: 45, scale: 0.6 }}
            animate={{
              y: ["105%", "-12%"],
              opacity: [0, 0.55, 0.35, 0],
              rotate: [45, 225],
              scale: [0.6, 1, 0.7],
            }}
            transition={{
              duration: mote.d,
              delay: mote.delay,
              repeat: Infinity,
              ease: "linear",
            }}
            style={{ left: `${mote.x}%`, width: mote.s, height: mote.s }}
            className="absolute bottom-0 bg-gold-200/80 shadow-[0_0_8px_rgba(245,230,189,0.75)]"
          />
        ))}
    </div>
  );
}
