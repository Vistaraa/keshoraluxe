"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { CornerFlourish, Lotus } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

/** Prevent replaying during client-side SPA navigations within the same page load. */
let hasPlayedThisLoad = false;

type DoorState = "closed" | "knocking" | "opening" | "docking" | "skip" | "done";

/** Subtle synthesized wooden-and-brass "knock-knock" acoustics triggered only on user click/tap. */
function playKnockSound() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const strike = (offset: number, pitch: number, gainPeak: number) => {
      const t = ctx.currentTime + offset;
      // Warm heavy-teakwood thud
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.11);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(gainPeak, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);

      // Soft brass ring overtone
      const brass = ctx.createOscillator();
      const bGain = ctx.createGain();
      brass.type = "sine";
      brass.frequency.setValueAtTime(740, t);
      brass.frequency.exponentialRampToValueAtTime(520, t + 0.09);
      bGain.gain.setValueAtTime(0.001, t);
      bGain.gain.exponentialRampToValueAtTime(gainPeak * 0.22, t + 0.006);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      brass.connect(bGain);
      bGain.connect(ctx.destination);
      brass.start(t);
      brass.stop(t + 0.12);
    };
    strike(0.05, 148, 0.28);
    strike(0.24, 134, 0.24);
    setTimeout(() => void ctx.close().catch(() => {}), 800);
  } catch {
    /* ignore Web Audio restrictions */
  }
}

/**
 * "Mahal Dwar" — interactive knock-to-enter Rajwadi carved palace doors.
 * Closed on entry → visitor taps the brass knocker/doors → realistic double knock →
 * smooth 3D doors open over a full-screen blurred backdrop → centered Keshora Luxe
 * logo + "Welcome to Keshora Luxe Store" reveal → wordmark glides smoothly to header center.
 */
export function PalaceDoors({
  welcome,
  storeWelcome,
  knock,
  knockHint,
  enter,
}: {
  welcome: string;
  storeWelcome: string;
  knock: string;
  knockHint: string;
  enter: string;
}) {
  const [state, setState] = useState<DoorState>(() => (hasPlayedThisLoad ? "done" : "closed"));
  const stateRef = useRef<DoorState>(state);
  stateRef.current = state;
  const knockBtnRef = useRef<HTMLButtonElement>(null);
  const heroLogoRef = useRef<HTMLDivElement>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wasOpeningRef = useRef(false);
  const [dockStyle, setDockStyle] = useState<CSSProperties | undefined>(undefined);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  }, []);

  const beginDocking = useCallback(() => {
    const fromEl = heroLogoRef.current;
    const toEl =
      document.querySelector<HTMLElement>("#header-brand-logo img") ??
      document.getElementById("header-brand-logo");
    if (fromEl && toEl) {
      const from = fromEl.getBoundingClientRect();
      const to = toEl.getBoundingClientRect();
      if (from.width > 0 && from.height > 0 && to.height > 0) {
        const dx = to.left + to.width / 2 - (from.left + from.width / 2);
        const dy = to.top + to.height / 2 - (from.top + from.height / 2);
        const scale = Math.min(1, to.height / from.height);
        setDockStyle({
          "--dock-x": `${dx.toFixed(1)}px`,
          "--dock-y": `${dy.toFixed(1)}px`,
          "--dock-scale": scale.toFixed(3),
        } as CSSProperties);
      }
    }
    stateRef.current = "docking";
    setState("docking");
  }, []);

  const triggerKnock = useCallback(() => {
    if (stateRef.current !== "closed") return;
    stateRef.current = "knocking";
    hasPlayedThisLoad = true;
    clearTimers();
    playKnockSound();
    document.documentElement.setAttribute("data-door-stage", "welcome");
    setState("knocking");
    timersRef.current.push(
      setTimeout(() => {
        wasOpeningRef.current = true;
        stateRef.current = "opening";
        setState("opening");
        window.dispatchEvent(new Event("keshora:doors-open"));
      }, 600),
      setTimeout(() => {
        beginDocking();
      }, 2850),
      setTimeout(() => {
        document.body.style.overflow = "";
      }, 3400),
      setTimeout(() => {
        document.documentElement.removeAttribute("data-door-stage");
      }, 3950),
      setTimeout(() => {
        stateRef.current = "done";
        setState("done");
      }, 5000),
    );
  }, [beginDocking, clearTimers]);

  const triggerSkip = useCallback(() => {
    if (stateRef.current === "done" || stateRef.current === "skip") return;
    stateRef.current = "skip";
    hasPlayedThisLoad = true;
    clearTimers();
    document.documentElement.removeAttribute("data-door-stage");
    window.dispatchEvent(new Event("keshora:doors-open"));
    setState("skip");
    timersRef.current.push(
      setTimeout(() => {
        stateRef.current = "done";
        setState("done");
      }, wasOpeningRef.current ? 380 : 750),
    );
  }, [clearTimers]);

  useEffect(() => {
    if (hasPlayedThisLoad || document.documentElement.dataset.door === "seen") {
      hasPlayedThisLoad = true;
      stateRef.current = "done";
      setState("done");
      return;
    }
    const focusTimer = setTimeout(() => knockBtnRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") triggerSkip();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
      document.documentElement.removeAttribute("data-door-stage");
      clearTimers();
    };
  }, [clearTimers, triggerSkip]);

  useEffect(() => {
    if (state === "done" || state === "skip") {
      document.body.style.overflow = "";
      if (state === "done") document.documentElement.removeAttribute("data-door-stage");
      return;
    }
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [state]);

  if (state === "done") return null;

  const isOpened = state === "opening" || state === "docking" || (state === "skip" && wasOpeningRef.current);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={welcome}
      className={cn(
        "palace-doors",
        state === "closed" && "is-closed",
        state === "knocking" && "is-knocking",
        isOpened && "is-opening",
        state === "docking" && "is-docking",
        state === "skip" && "is-skip",
      )}
      onClick={() => {
        if (state === "closed") triggerKnock();
      }}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === "pd-fade") {
          clearTimers();
          document.documentElement.removeAttribute("data-door-stage");
          stateRef.current = "done";
          setState("done");
        }
      }}
    >
      {/* Warm golden threshold light revealed behind the parting doors */}
      <div className="palace-doors__glow" aria-hidden />

      {/* Outer carved threshold border */}
      <div className="palace-doors__frame" aria-hidden>
        <CornerFlourish className="absolute top-2.5 left-2.5 size-12 text-gold-300/80 sm:top-4 sm:left-4 sm:size-16" />
        <CornerFlourish className="absolute top-2.5 right-2.5 size-12 rotate-90 text-gold-300/80 sm:top-4 sm:right-4 sm:size-16" />
        <CornerFlourish className="absolute right-2.5 bottom-2.5 size-12 rotate-180 text-gold-300/80 sm:right-4 sm:bottom-4 sm:size-16" />
        <CornerFlourish className="absolute bottom-2.5 left-2.5 size-12 -rotate-90 text-gold-300/80 sm:bottom-4 sm:left-4 sm:size-16" />
      </div>

      {/* 3D Perspective Door Leaves */}
      <div className="palace-doors__stage" aria-hidden>
        {(["left", "right"] as const).map((side) => (
          <div key={side} className={`palace-door palace-door--${side}`}>
            <div className="palace-door__face palace-door__face--front">
              <Image
                src={side === "left" ? "/brand/door-left.webp" : "/brand/door-right.webp"}
                alt=""
                fill
                priority
                sizes="50vw"
                className={cn("object-cover", side === "left" ? "object-right" : "object-left")}
              />
              <span className="palace-door__shade" />
            </div>
            {/* Solid 3D door slab edge & inner back face */}
            <div className="palace-door__edge" />
            <div className="palace-door__face palace-door__face--back" />
          </div>
        ))}
      </div>

      {/* Golden light ray down the center seam */}
      <div className="palace-doors__seam" aria-hidden />

      {/* Knock sound-wave ripples */}
      <div className="palace-doors__ripples" aria-hidden>
        <span className="palace-doors__ripple palace-doors__ripple--1" />
        <span className="palace-doors__ripple palace-doors__ripple--2" />
      </div>

      {/* Interactive Royal Keshora Crest & Brass Ring Knocker */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (state === "closed") triggerKnock();
        }}
        aria-label={knock}
        className={cn("palace-doors__seal group", FOCUS_RING)}
      >
        <Image
          src="/brand/monogram.png"
          alt=""
          width={480}
          height={349}
          priority
          className="w-[54%] drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] transition-transform duration-300 group-hover:scale-105"
        />
        <span aria-hidden className="palace-doors__knocker" />
      </button>

      {/* Post-open centered royal store welcome showcase on luminous white Maharaja Rajshahi canvas */}
      <div className="palace-doors__welcome" aria-hidden>
        <div className="palace-doors__welcome-veil">
          <div className="palace-doors__welcome-royal-border pointer-events-none absolute inset-4 border border-gold/45 sm:inset-7">
            <div className="absolute inset-1.5 border border-gold/25" />
            <CornerFlourish className="absolute top-2.5 left-2.5 h-8 w-8 text-gold-600/75 sm:top-3.5 sm:left-3.5 sm:h-11 sm:w-11" />
            <CornerFlourish className="absolute top-2.5 right-2.5 h-8 w-8 -scale-x-100 text-gold-600/75 sm:top-3.5 sm:right-3.5 sm:h-11 sm:w-11" />
            <CornerFlourish className="absolute bottom-2.5 left-2.5 h-8 w-8 -scale-y-100 text-gold-600/75 sm:bottom-3.5 sm:left-3.5 sm:h-11 sm:w-11" />
            <CornerFlourish className="absolute right-2.5 bottom-2.5 h-8 w-8 -scale-x-100 -scale-y-100 text-gold-600/75 sm:right-3.5 sm:bottom-3.5 sm:h-11 sm:w-11" />
          </div>
        </div>
        <div className="palace-doors__welcome-inner">
          <Image
            src="/brand/monogram.png"
            alt=""
            width={480}
            height={349}
            priority
            className="palace-doors__welcome-crest mx-auto mb-2.5 w-20 drop-shadow-[0_4px_14px_rgba(91,14,26,0.2)] sm:mb-3 sm:w-24 md:w-28"
          />
          <div ref={heroLogoRef} style={dockStyle} className="palace-doors__welcome-logo">
            <Image
              src="/brand/wordmark.png"
              alt="Keshora Luxe"
              width={720}
              height={173}
              priority
              className="mx-auto h-16 w-auto drop-shadow-[0_6px_18px_rgba(91,14,26,0.22)] sm:h-24 md:h-28"
            />
          </div>
          <div className="palace-doors__welcome-copy mt-5 px-4">
            <div className="mx-auto mb-3.5 flex items-center justify-center gap-3">
              <span className="block h-px w-16 bg-gradient-to-r from-transparent to-gold-600/80 sm:w-24" />
              <Lotus className="h-3.5 w-3.5 text-gold-600" />
              <span className="block h-px w-16 bg-gradient-to-l from-transparent to-gold-600/80 sm:w-24" />
            </div>
            <p className="font-display text-2xl tracking-wide text-maroon italic drop-shadow-[0_1px_0_rgba(255,255,255,0.9)] sm:text-4xl">
              {storeWelcome}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom welcome caption, knock cue & direct skip control */}
      <div className="palace-doors__text">
        <p className="font-display text-lg text-gold-100 italic sm:text-2xl">{welcome}</p>
        {state === "closed" && <p className="mt-1 text-xs tracking-wide text-gold-200/90 sm:text-sm">{knockHint}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {state === "closed" ? (
            <button
              ref={knockBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerKnock();
              }}
              className={buttonClass("gold", "md", "tracking-[0.22em]")}
            >
              {knock}
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerSkip();
              }}
              className={buttonClass("outline-light", "md", "tracking-[0.22em]")}
            >
              {enter}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
