"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Gem, Pause, Play, ShieldCheck, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatINR, type Purity, type RateDeltas, type RateTable } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

const IST_DATE = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", timeZone: "Asia/Kolkata" });
const POLL_MS = 5 * 60_000;

interface TickerLabels {
  todayRate: string;
  gold24: string;
  gold22: string;
  gold18: string;
  silver: string;
  shipping: string;
  hallmark: string;
  exchange: string;
  pauseLabel: string;
  playLabel: string;
}

type RateItem = { purity: Purity; text: string; lead?: boolean };
type TrustItem = { icon: typeof Truck; text: string };

function DeltaPill({ delta }: { delta: number }) {
  const up = delta > 0;
  return (
    <span
      className={cn(
        "rounded px-1.5 py-px text-[10px] font-medium tabular-nums tracking-tight",
        up
          ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"
          : "bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30",
      )}
    >
      {up ? "▲ +" : "▼ −"}
      {formatINR(Math.abs(delta))}
    </span>
  );
}

const EMPTY_DELTAS: RateDeltas = {};

export function RateTickerMarquee({
  initialRates,
  initialDeltas = EMPTY_DELTAS,
  initialUpdatedAt = null,
  labels,
}: {
  initialRates: RateTable;
  initialDeltas?: RateDeltas;
  initialUpdatedAt?: string | null;
  labels: TickerLabels;
}) {
  const [rates, setRates] = useState<RateTable>(initialRates);
  const [deltas, setDeltas] = useState<RateDeltas>(initialDeltas);
  const [updatedAt, setUpdatedAt] = useState<string | null>(initialUpdatedAt);
  const [paused, setPaused] = useState(false);

  const propsKey = `${JSON.stringify(initialRates)}|${JSON.stringify(initialDeltas)}|${initialUpdatedAt ?? ""}`;
  const prevPropsKey = useRef(propsKey);

  useEffect(() => {
    if (prevPropsKey.current === propsKey) return;
    prevPropsKey.current = propsKey;
    setRates(initialRates);
    setDeltas(initialDeltas);
    setUpdatedAt(initialUpdatedAt);
  }, [propsKey, initialRates, initialDeltas, initialUpdatedAt]);

  useEffect(() => {
    let alive = true;
    const syncRates = () => {
      fetch("/api/rates", { cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ table?: RateTable; deltas?: RateDeltas; updatedAt?: string | null }>) : null))
        .then((d) => {
          if (!alive || !d?.table) return;
          setRates(d.table);
          if (d.deltas) setDeltas(d.deltas);
          if (d.updatedAt !== undefined) setUpdatedAt(d.updatedAt);
        })
        .catch(() => {});
    };

    syncRates();
    const timer = window.setInterval(syncRates, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") syncRates();
    };
    window.addEventListener("focus", syncRates);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", syncRates);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const rateItems: RateItem[] = [
    { purity: "K24", lead: true, text: `${labels.todayRate} · ${labels.gold24} ${formatINR(rates.K24 ?? 0)}/g` },
    { purity: "K22", text: `${labels.gold22} ${formatINR(rates.K22 ?? 0)}/g` },
    { purity: "K18", text: `${labels.gold18} ${formatINR(rates.K18 ?? 0)}/g` },
    { purity: "SILVER_925", text: `${labels.silver} ${formatINR(rates.SILVER_925 ?? 0)}/g` },
  ];

  const trustItems: TrustItem[] = [
    { icon: Truck, text: labels.shipping },
    { icon: BadgeCheck, text: labels.hallmark },
    { icon: ShieldCheck, text: labels.exchange },
  ];

  const dateLabel = updatedAt ? IST_DATE.format(new Date(updatedAt)) : null;

  const row = (hidden: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {rateItems.map(({ purity, text, lead }) => {
        const move = deltas[purity]?.delta ?? 0;
        return (
          <li key={purity} className="flex items-center gap-2 px-4 whitespace-nowrap sm:px-5">
            <Link
              href="/gold-rate"
              tabIndex={hidden ? -1 : undefined}
              className="group flex items-center gap-2 transition hover:text-gold-300"
            >
              {lead ? (
                <>
                  <span aria-hidden className="relative flex size-2 items-center justify-center">
                    <span className="motion-safe:animate-ping absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-300" />
                  </span>
                  <span className="rounded bg-gold/15 px-2 py-px text-[10px] font-semibold tracking-wider text-gold-200 ring-1 ring-gold/30">
                    SURAT LIVE{dateLabel ? ` · ${dateLabel}` : ""}
                  </span>
                </>
              ) : (
                <Gem className="size-3.5 text-gold-300" strokeWidth={1.5} aria-hidden />
              )}
              {" "}
              <span className="tabular-nums transition-opacity duration-300">{text}</span>
              {" "}
              {move !== 0 && <DeltaPill delta={move} />}
            </Link>
            <span aria-hidden className="ml-4 size-1 rotate-45 bg-gold/60 sm:ml-5" />
          </li>
        );
      })}
      {trustItems.map(({ icon: Icon, text }, i) => (
        <li key={i} className="flex items-center gap-2 px-4 whitespace-nowrap sm:px-5">
          <Icon className="size-3.5 text-gold-300" strokeWidth={1.5} aria-hidden />
          <span>{text}</span>
          <span aria-hidden className="ml-4 size-1 rotate-45 bg-gold/60 sm:ml-5" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative flex flex-1 items-center overflow-hidden">
      <div className="relative flex-1 overflow-hidden">
        <div
          className={cn(
            "flex w-max animate-marquee hover:[animation-play-state:paused]",
            paused && "[animation-play-state:paused]",
          )}
        >
          {row(false)}
          {row(true)}
        </div>
        <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-maroon-950 to-transparent" />
        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-maroon-950 to-transparent" />
      </div>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={paused ? labels.playLabel : labels.pauseLabel}
        className={cn(
          "grid size-9 shrink-0 place-items-center border-l border-gold/20 text-gold-200 transition hover:bg-white/10 hover:text-gold-100",
          FOCUS_RING,
        )}
      >
        {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
      </button>
    </div>
  );
}
