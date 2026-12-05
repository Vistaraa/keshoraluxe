import type { Gender, MetalColour, Purity, StoneType } from "@prisma/client";
import { SORTS, WEIGHT_BUCKETS, type ListFilters, type Sort, type WeightBucketKey } from "./catalog";

export { WEIGHT_BUCKETS, type WeightBucketKey };

export type SearchParams = Record<string, string | string[] | undefined>;

const PURITIES: Purity[] = ["K24", "K22", "K18", "K14", "SILVER_999", "SILVER_925", "PT_950"];
const COLOURS: MetalColour[] = ["YELLOW", "ROSE", "WHITE", "TWO_TONE"];
const STONES: StoneType[] = ["DIAMOND", "POLKI", "KUNDAN", "EMERALD", "RUBY", "SAPPHIRE", "PEARL", "CZ", "OTHER"];
const GENDERS: Gender[] = ["WOMEN", "MEN", "KIDS", "UNISEX"];

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | string[] | undefined) => {
  const n = Number(one(v));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const csv = <T extends string>(raw: string | undefined, allowed: readonly T[]) =>
  (raw ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s): s is T => allowed.includes(s as T));

/** Reads listing filters from the URL, ignoring anything malformed. */
export function parseFilters(sp: SearchParams): ListFilters {
  const sort = one(sp.sort) as Sort | undefined;
  const weight = one(sp.weight) as WeightBucketKey | undefined;
  return {
    collection: one(sp.collection) || undefined,
    occasion: one(sp.occasion) || undefined,
    purity: csv(one(sp.purity), PURITIES),
    colour: csv(one(sp.colour), COLOURS),
    stone: csv(one(sp.stone), STONES),
    gender: csv(one(sp.gender), GENDERS),
    weight: WEIGHT_BUCKETS.some((w) => w.key === weight) ? weight : undefined,
    ready: one(sp.ready) === "1" || one(sp.ready) === "true" || undefined,
    min: num(sp.min),
    max: num(sp.max),
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: num(sp.page),
    q: one(sp.q)?.slice(0, 80) || undefined,
  };
}

/** Builds `path?query` from the current params with some keys changed (null removes a key). Resets paging. */
export function hrefWith(path: string, sp: SearchParams, changes: Record<string, string | null>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const val = one(v);
    if (val && k !== "page") params.set(k, val);
  }
  for (const [k, v] of Object.entries(changes)) {
    if (v === null || v === "") params.delete(k);
    else params.set(k, v);
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export const PRICE_BUCKETS = [
  { key: "under25", min: null, max: 25000 },
  { key: "25to75", min: 25000, max: 75000 },
  { key: "75to150", min: 75000, max: 150000 },
  { key: "above150", min: 150000, max: null },
] as const;
