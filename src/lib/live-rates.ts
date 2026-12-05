import type { Metal, Purity } from "@prisma/client";
import { revalidateStore } from "@/lib/admin/util";
import { refreshCachedPrices } from "@/lib/catalog";
import { db } from "@/lib/db";

const IST_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });
const GRAMS_PER_TROY_OUNCE = 31.1034768;
// Fallback spread if regional Surat feeds are temporarily unreachable (includes customs duty + local premium + GST).
const INDIA_RETAIL_FALLBACK_FACTOR = 1.158;
const SURAT_SYNC_TAG = "surat-bullion-sync";
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const PURITY_METAL: Record<Purity, Metal> = {
  K24: "GOLD",
  K22: "GOLD",
  K18: "GOLD",
  K14: "GOLD",
  SILVER_999: "SILVER",
  SILVER_925: "SILVER",
  PT_950: "PLATINUM",
};

let inflightSync: Promise<{ synced: boolean; updated: number }> | null = null;
let lastCheckedDay = "";

export interface LiveBullionQuote {
  K24: number;
  K22: number;
  K18: number;
  K14: number;
  SILVER_999: number;
  SILVER_925: number;
}

export interface MarketQuoteResult {
  rates: LiveBullionQuote;
  prevRates?: Partial<LiveBullionQuote>;
  source: "surat" | "spot-fallback";
}

function stripHtmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function parseIndianNumber(raw: string): number {
  const n = Number(raw.replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : NaN;
}

/** Extracts today's Surat 24K, 22K, 18K per-gram prices and their day-over-day changes from GoodReturns Surat HTML. */
export function parseSuratGoldHtml(html: string): {
  k24: number;
  k22: number;
  k18: number;
  prevK24?: number;
  prevK22?: number;
  prevK18?: number;
} | null {
  const text = stripHtmlText(html);
  const grab = (karat: "24K" | "22K" | "18K") => {
    const m = text.match(new RegExp(`${karat}\\s*Gold\\s*/g\\s*₹\\s*([0-9,]+)(?:\\s*([+-]\\s*[0-9,]+))?`, "i"));
    if (!m) return null;
    const rate = parseIndianNumber(m[1]);
    if (!Number.isFinite(rate) || rate < 1000) return null;
    let prev: number | undefined;
    if (m[2]) {
      const delta = parseIndianNumber(m[2].replace(/\s+/g, ""));
      if (Number.isFinite(delta) && rate - delta > 500) prev = rate - delta;
    }
    return { rate: Math.round(rate), prev: prev != null ? Math.round(prev) : undefined };
  };

  const r24 = grab("24K");
  const r22 = grab("22K");
  const r18 = grab("18K");
  if (!r24 || !r22 || !r18) return null;
  if (!(r24.rate > r22.rate && r22.rate > r18.rate)) return null;

  return {
    k24: r24.rate,
    k22: r22.rate,
    k18: r18.rate,
    prevK24: r24.prev,
    prevK22: r22.prev,
    prevK18: r18.prev,
  };
}

/** Extracts today's Surat pure silver (per gram) and day-over-day move from GoodReturns Silver Surat HTML. */
export function parseSuratSilverHtml(html: string): { silver999: number; prevSilver999?: number } | null {
  const text = stripHtmlText(html);
  const m = text.match(/Silver\s*\/g\s*₹\s*([0-9,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const silver999 = Math.round(parseIndianNumber(m[1]));
  if (!Number.isFinite(silver999) || silver999 < 20) return null;

  let prevSilver999: number | undefined;
  const kgMatch = text.match(/Last\s*10\s*Days[\s\S]{0,220}?₹\s*([0-9,]+)\s*\(([+-]?[0-9,]+)\)/i);
  if (kgMatch) {
    const deltaKg = parseIndianNumber(kgMatch[2]);
    if (Number.isFinite(deltaKg)) {
      const deltaPerGram = Math.round(deltaKg / 1000);
      if (silver999 - deltaPerGram > 10) prevSilver999 = silver999 - deltaPerGram;
    }
  }
  return { silver999, prevSilver999 };
}

async function fetchSuratQuote(): Promise<MarketQuoteResult | null> {
  try {
    const signal = AbortSignal.timeout(6000);
    const headers = { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml" };
    const [goldRes, silverRes] = await Promise.all([
      fetch("https://www.goodreturns.in/gold-rates/surat.html", { signal, headers, cache: "no-store" }),
      fetch("https://www.goodreturns.in/silver-rates/surat.html", { signal, headers, cache: "no-store" }),
    ]);
    if (!goldRes.ok) return null;

    const gold = parseSuratGoldHtml(await goldRes.text());
    if (!gold) return null;

    const silver = silverRes.ok ? parseSuratSilverHtml(await silverRes.text()) : null;
    const silver999 = silver?.silver999 ?? Math.round((gold.k24 / 75) / 1) * 1;
    const silver925 = Math.round(silver999 * 0.925);

    const k14 = Math.round(gold.k24 * (14 / 24));
    const prevRates: Partial<LiveBullionQuote> = {};
    if (gold.prevK24) prevRates.K24 = gold.prevK24;
    if (gold.prevK22) prevRates.K22 = gold.prevK22;
    if (gold.prevK18) prevRates.K18 = gold.prevK18;
    if (gold.prevK24) prevRates.K14 = Math.round(gold.prevK24 * (14 / 24));
    if (silver?.prevSilver999) {
      prevRates.SILVER_999 = silver.prevSilver999;
      prevRates.SILVER_925 = Math.round(silver.prevSilver999 * 0.925);
    }

    return {
      rates: {
        K24: gold.k24,
        K22: gold.k22,
        K18: gold.k18,
        K14: k14,
        SILVER_999: silver999,
        SILVER_925: silver925,
      },
      prevRates,
      source: "surat",
    };
  } catch {
    return null;
  }
}

async function fetchSpotFallback(): Promise<MarketQuoteResult | null> {
  try {
    const signal = AbortSignal.timeout(4500);
    const [xauRes, xagRes, fxRes] = await Promise.all([
      fetch("https://api.gold-api.com/price/XAU", { signal, cache: "no-store" }),
      fetch("https://api.gold-api.com/price/XAG", { signal, cache: "no-store" }),
      fetch("https://open.er-api.com/v6/latest/USD", { signal, cache: "no-store" }),
    ]);
    if (!xauRes.ok || !xagRes.ok || !fxRes.ok) return null;

    const [xau, xag, fx] = (await Promise.all([xauRes.json(), xagRes.json(), fxRes.json()])) as [
      { price?: number },
      { price?: number },
      { rates?: Record<string, number> },
    ];
    const inr = fx?.rates?.INR;
    if (!xau?.price || !xag?.price || !inr || xau.price <= 0 || xag.price <= 0 || inr <= 0) return null;

    const k24 = Math.round(((xau.price / GRAMS_PER_TROY_OUNCE) * inr * INDIA_RETAIL_FALLBACK_FACTOR) / 5) * 5;
    const k22 = Math.round((k24 * (22 / 24)) / 5) * 5;
    const k18 = Math.round((k24 * (18 / 24)) / 5) * 5;
    const k14 = Math.round((k24 * (14 / 24)) / 5) * 5;
    const silver999 = Math.round((xag.price / GRAMS_PER_TROY_OUNCE) * inr * INDIA_RETAIL_FALLBACK_FACTOR);
    const silver925 = Math.round(silver999 * 0.925);

    if (k24 < 1000 || k22 < 1000 || silver925 < 10) return null;
    return {
      rates: { K24: k24, K22: k22, K18: k18, K14: k14, SILVER_999: silver999, SILVER_925: silver925 },
      source: "spot-fallback",
    };
  } catch {
    return null;
  }
}

/** Fetches today's live Surat retail gold & silver ₹/g benchmark, falling back to spot+INR if unavailable. */
export async function fetchIndianMarketRates(): Promise<LiveBullionQuote | null> {
  const quote = (await fetchSuratQuote()) ?? (await fetchSpotFallback());
  return quote?.rates ?? null;
}

/**
 * Updates MetalRate + RateHistory once per IST calendar day from live Surat bullion rates.
 * Preserves same-day manual overrides made by an admin email. Safe no-op during build/tests.
 */
export async function syncDailyRatesIfStale(force = false): Promise<{ synced: boolean; updated: number }> {
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.VITEST) {
    return { synced: false, updated: 0 };
  }
  const today = IST_DAY.format(new Date());
  if (!force && lastCheckedDay === today) return { synced: false, updated: 0 };
  if (inflightSync) return inflightSync;

  inflightSync = (async () => {
    try {
      const existing = await db.metalRate.findMany();
      const latest = existing.reduce<Date | null>((d, r) => (!d || r.updatedAt > d ? r.updatedAt : d), null);
      const allSyncedFromSuratToday =
        existing.length > 0 &&
        existing.every((r) => IST_DAY.format(r.updatedAt) === today && (r.updatedBy === SURAT_SYNC_TAG || r.updatedBy?.includes("@")));

      if (!force && (allSyncedFromSuratToday || (latest && IST_DAY.format(latest) === today && existing.some((r) => r.updatedBy?.includes("@"))))) {
        lastCheckedDay = today;
        return { synced: false, updated: 0 };
      }

      const market = (await fetchSuratQuote()) ?? (await fetchSpotFallback());
      if (!market) return { synced: false, updated: 0 };
      const quote = market.rates;

      const targetPurities: (keyof LiveBullionQuote)[] = existing.length
        ? (existing.map((r) => r.purity).filter((p): p is keyof LiveBullionQuote => p in quote) as (keyof LiveBullionQuote)[])
        : ["K24", "K22", "K18", "SILVER_925"];

      const hasSuratBaseline = await db.rateHistory.count({ where: { createdBy: SURAT_SYNC_TAG } });
      const yesterdayTs = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const nowTs = new Date();
      const ops = [];
      let updatedCount = 0;

      // Clear any earlier spot-formula synthetic entries when migrating onto genuine Surat daily history.
      if (market.source === "surat" && hasSuratBaseline === 0) {
        ops.push(db.rateHistory.deleteMany({ where: { createdBy: "live-market-sync" } }));
      }

      for (const purity of targetPurities) {
        const nextVal = quote[purity];
        const prevRow = existing.find((r) => r.purity === purity);
        const prevVal = prevRow ? Number(prevRow.ratePerGram) : null;
        const suratPrev = market.prevRates?.[purity];

        if (market.source === "surat" && hasSuratBaseline === 0 && suratPrev != null && suratPrev !== nextVal) {
          ops.push(
            db.rateHistory.create({
              data: {
                purity,
                ratePerGram: suratPrev,
                createdAt: yesterdayTs,
                createdBy: SURAT_SYNC_TAG,
              },
            }),
          );
        } else if (prevRow && hasSuratBaseline === 0 && prevVal != null && prevVal !== nextVal) {
          ops.push(
            db.rateHistory.create({
              data: {
                purity,
                ratePerGram: prevVal,
                createdAt: prevRow.updatedAt,
                createdBy: prevRow.updatedBy ?? "seed",
              },
            }),
          );
        }

        if (prevVal !== nextVal || !prevRow || force || prevRow.updatedBy !== SURAT_SYNC_TAG) {
          ops.push(
            db.metalRate.upsert({
              where: { purity },
              update: { ratePerGram: nextVal, updatedBy: market.source === "surat" ? SURAT_SYNC_TAG : "live-market-sync" },
              create: {
                purity,
                metal: PURITY_METAL[purity],
                ratePerGram: nextVal,
                updatedBy: market.source === "surat" ? SURAT_SYNC_TAG : "live-market-sync",
              },
            }),
          );
          if (prevVal !== nextVal || (market.source === "surat" && hasSuratBaseline === 0)) {
            ops.push(
              db.rateHistory.create({
                data: {
                  purity,
                  ratePerGram: nextVal,
                  createdAt: nowTs,
                  createdBy: market.source === "surat" ? SURAT_SYNC_TAG : "live-market-sync",
                },
              }),
            );
            updatedCount++;
          }
        }
      }

      if (ops.length > 0) {
        await db.$transaction(ops);
        await refreshCachedPrices();
        try {
          revalidateStore();
        } catch {
          /* ignore if outside Next cache context */
        }
      }

      lastCheckedDay = today;
      return { synced: updatedCount > 0 || ops.length > 0, updated: updatedCount };
    } finally {
      inflightSync = null;
    }
  })();

  return inflightSync;
}
