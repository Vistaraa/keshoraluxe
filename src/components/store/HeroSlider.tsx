"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import { m, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { CornerFlourish, Lotus, OrnamentDivider } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { BgVideo } from "./BgVideo";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: string;
  href: string;
  image: string;
  /** Portrait crop for phones. */
  imageMob?: string | null;
  /** Silent background video; the image is its poster. */
  video?: string | null;
}

const INTERVAL = 7500;
const FIRST_INTERVAL = 10000;
const SIZES = "(min-width: 1024px) 66vw, 100vw";

/** Photo for one slide; with a phone image, an art-directed <picture> (only one file downloads). */
function SlideImage({ s, priority }: { s: HeroSlide; priority: boolean }) {
  const common = { alt: "", fill: true, sizes: SIZES, priority, unoptimized: s.image.endsWith(".svg") } as const;
  if (!s.imageMob) return <Image src={s.image} {...common} alt="" className="object-cover" />;
  const {
    props: { srcSet: desktop },
  } = getImageProps({ ...common, src: s.image });
  const {
    props: { srcSet: mobile, ...rest },
  } = getImageProps({ ...common, src: s.imageMob });
  return (
    <picture>
      <source media="(min-width: 768px)" srcSet={desktop} sizes={SIZES} />
      <img {...rest} alt="" srcSet={mobile} className="object-cover" />
    </picture>
  );
}

export function HeroSlider({
  slides,
  primary = { label: "See Today's Rate", href: "/gold-rate" },
  secondary = { label: "Book a Visit", href: "/appointment" },
}: {
  slides: HeroSlide[];
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string };
  pauseLabel?: string;
  playLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [animate, setAnimate] = useState(false);
  const [shimmerEpoch, setShimmerEpoch] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const programmaticScrollRef = useRef(false);
  const reduce = useReducedMotion();

  const activeDurationSec = (animate ? INTERVAL : FIRST_INTERVAL) / 1000;

  useEffect(() => {
    const onDoorsOpen = () => setShimmerEpoch((e) => e + 1);
    window.addEventListener("keshora:doors-open", onDoorsOpen);
    return () => window.removeEventListener("keshora:doors-open", onDoorsOpen);
  }, []);

  useEffect(() => {
    return () => clearTimeout(syncTimerRef.current);
  }, []);

  const go = useCallback(
    (i: number) => {
      setAnimate(true);
      setIndex((i + slides.length) % slides.length);
    },
    [slides.length],
  );

  // Smoothly scroll the strictly clipped side video track whenever `index` changes.
  useEffect(() => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const targetLeft = index * el.clientWidth;
    if (Math.abs(el.scrollLeft - targetLeft) < 4) return;
    programmaticScrollRef.current = true;
    el.scrollTo({ left: targetLeft, behavior: reduce ? "auto" : "smooth" });
    const release = setTimeout(() => {
      programmaticScrollRef.current = false;
    }, 650);
    return () => clearTimeout(release);
  }, [index, reduce]);

  // Sync the editorial text panel when the visitor scrolls or swipes inside the video showcase.
  const handleTrackScroll = () => {
    if (programmaticScrollRef.current) return;
    const el = trackRef.current;
    if (!el || el.clientWidth === 0 || slides.length < 2) return;
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      const snapped = Math.round(el.scrollLeft / el.clientWidth);
      const clamped = Math.max(0, Math.min(slides.length - 1, snapped));
      if (clamped !== index) {
        setAnimate(true);
        setIndex(clamped);
      }
    }, 80);
  };

  useEffect(() => {
    if (hovered || slides.length < 2) return;
    const id = setTimeout(() => go(index + 1), animate ? INTERVAL : FIRST_INTERVAL);
    return () => clearTimeout(id);
  }, [index, hovered, go, animate, slides.length]);

  return (
    <section
      aria-roledescription="carousel"
      className="relative overflow-hidden bg-maroon text-ivory"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
    >
      {/* Unified Maharaja Darbar Sanctuary Canvas — balanced proportions, pure video & editorial text */}
      <div className="relative flex flex-col lg:min-h-[470px] lg:flex-row lg:items-stretch xl:min-h-[520px]">
        {/* ── Side Scrolling Full-Video Showcase (top on mobile, seamlessly right-anchored on desktop) ── */}
        <div className="relative aspect-video w-full overflow-hidden bg-maroon lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[66%]">
          <div
            ref={trackRef}
            role="region"
            aria-label="Featured collection films"
            onScroll={handleTrackScroll}
            className="scrollbar-none flex size-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth"
          >
            {slides.map((s, i) => (
              <div
                key={i}
                aria-hidden={i !== index}
                className="relative h-full w-full shrink-0 snap-center overflow-hidden bg-maroon"
              >
                <SlideImage s={s} priority={i === 0} />
                {s.video && <BgVideo src={s.video} active={i === index} className="object-cover" />}
              </div>
            ))}
          </div>

          {/* Mobile: soft velvet melt from video bottom into editorial panel */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-maroon via-maroon/55 to-transparent lg:hidden"
          />

          {/* Desktop: seamless blurred silk feathering merge across the left edge of the film (uniform maroon tone) */}
          <div
            aria-hidden
            style={{
              maskImage: "linear-gradient(to right, black 0%, black 38%, transparent 100%)",
              WebkitMaskImage: "linear-gradient(to right, black 0%, black 38%, transparent 100%)",
            }}
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-56 backdrop-blur-md lg:block xl:w-64"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 hidden w-64 bg-gradient-to-r from-maroon via-maroon/75 via-40% to-transparent lg:block xl:w-76"
          />

          {/* Whisper-thin Cinema Progress Hairlines tucked quietly in bottom-right without darkening the bottom band */}
          {slides.length > 1 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-center px-6 pb-4 lg:justify-end lg:pr-20 lg:pb-7">
              <div className="pointer-events-auto flex w-40 items-center gap-2 sm:w-48">
                {slides.map((s, i) => {
                  const active = i === index;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => go(i)}
                      aria-label={s.title || `Film ${i + 1}`}
                      aria-current={active}
                      className={cn("group flex-1 py-2", FOCUS_RING)}
                    >
                      <span className="relative block h-[2px] w-full overflow-hidden bg-ivory/35 shadow-[0_1px_4px_rgba(20,2,5,0.5)] transition-colors group-hover:bg-ivory/65">
                        {active && (
                          <m.span
                            key={`bar-${index}-${animate ? "i" : "f"}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: reduce || hovered ? 0.25 : activeDurationSec, ease: "linear" }}
                            className="absolute inset-0 origin-left bg-gold-200 shadow-[0_0_10px_rgba(230,195,106,0.9)]"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Softly Masked Rajwadi Jaali Overlay on Left — dissolves into the film with zero hard edge ── */}
        <div
          aria-hidden
          style={{
            maskImage: "linear-gradient(to right, black 0%, black 66%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to right, black 0%, black 66%, transparent 100%)",
          }}
          className="bg-jaali-dark pointer-events-none absolute inset-y-0 left-0 hidden w-[56%] bg-maroon lg:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 hidden w-[54%] bg-[radial-gradient(ellipse_at_24%_48%,rgba(201,162,74,0.14),rgba(138,24,44,0.38)_46%,transparent_74%)] lg:block"
        />

        {/* ── Unified Maharaja Rajshahi Outer Palace Frame ── */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-4 z-20 hidden border border-gold/35 lg:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-8 left-6 z-20 hidden w-px bg-gradient-to-b from-transparent via-gold/25 to-transparent lg:block"
        />
        <CornerFlourish className="pointer-events-none absolute top-4 left-4 z-20 hidden size-12 text-gold/80 lg:block" />
        <CornerFlourish className="pointer-events-none absolute top-4 right-4 z-20 hidden size-12 rotate-90 text-gold/80 lg:block" />
        <CornerFlourish className="pointer-events-none absolute right-4 bottom-4 z-20 hidden size-12 rotate-180 text-gold/80 lg:block" />
        <CornerFlourish className="pointer-events-none absolute bottom-4 left-4 z-20 hidden size-12 -rotate-90 text-gold/80 lg:block" />

        {/* ── Left Royal Editorial Content (only curated typography & ornaments — no shifting buttons) ── */}
        <div className="bg-jaali-dark relative z-10 flex w-full flex-col justify-center px-6 py-9 sm:px-10 sm:py-12 lg:w-[46%] lg:bg-transparent lg:bg-none lg:py-16 lg:pr-6 lg:pl-[max(2.75rem,calc((100vw-80rem)/2+2.75rem))]">
          <div className="relative grid">
            {slides.map((s, i) => {
              const active = i === index;
              // Only the first slide's title is the page h1.
              const Title = i === 0 ? "h1" : "h2";
              return (
                <div
                  key={i}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} / ${slides.length}`}
                  aria-hidden={!active}
                  inert={!active}
                  className={cn(
                    "text-center transition-opacity duration-700 [grid-area:1/1] lg:text-left",
                    active ? "opacity-100" : "pointer-events-none opacity-0",
                  )}
                >
                  {s.eyebrow && (
                    <p
                      className={cn(
                        "relative inline-flex items-center gap-2.5 border border-gold/60 bg-maroon-950/80 px-4 py-1.5 font-display text-base text-gold-100 italic shadow-[0_8px_22px_-10px_rgba(0,0,0,0.6)] backdrop-blur-xs sm:text-xl",
                        active && animate && "animate-fade-up",
                      )}
                    >
                      <span aria-hidden className="pointer-events-none absolute inset-[2px] border border-gold/25" />
                      <span aria-hidden className="size-1.5 rotate-45 bg-gold-300" />
                      <span>{s.eyebrow}</span>
                      <span aria-hidden className="size-1.5 rotate-45 bg-gold-300" />
                    </p>
                  )}
                  <Title
                    className={cn(
                      "tracking-royal mt-5 text-balance font-heading text-[clamp(1.75rem,4.3vw,3.4rem)] leading-[1.1] font-semibold uppercase drop-shadow-[0_2px_16px_rgba(20,2,5,0.45)] sm:mt-6",
                      active && animate && "animate-fade-up [animation-delay:120ms]",
                    )}
                  >
                    <span
                      key={active ? `shimmer-${i}-${shimmerEpoch}` : `idle-${i}`}
                      style={active && shimmerEpoch > 0 ? { animationDelay: "1.4s" } : undefined}
                      className={active ? "text-gold-shimmer" : "text-gold-200"}
                    >
                      {s.title}
                    </span>
                  </Title>
                  <OrnamentDivider tone="light" className="mt-5 lg:justify-start" />
                  <p
                    className={cn(
                      "mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-ivory/92 drop-shadow-[0_1px_10px_rgba(20,2,5,0.4)] sm:text-base lg:mx-0",
                      active && animate && "animate-fade-up [animation-delay:240ms]",
                    )}
                  >
                    {s.subtitle}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Fixed Royal Hero CTAs — stay steady across all video and headline transitions */}
          <div className="relative mt-7 flex flex-wrap justify-center gap-3.5 lg:justify-start">
            <LinkButton href={primary.href} size="lg">
              <Lotus className="h-3.5 shrink-0 opacity-85" />
              {primary.label}
            </LinkButton>
            <LinkButton href={secondary.href} variant="outline-light" size="lg">
              {secondary.label}
              <ArrowRight className="size-3.5 shrink-0 opacity-85" aria-hidden />
            </LinkButton>
          </div>
        </div>
      </div>

      {/* Carved Royal Temple Border */}
      <div className="bg-temple h-3 bg-maroon-950" />
    </section>
  );
}
