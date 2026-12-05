"use server";

import type { Metal, Purity } from "@prisma/client";
import { z } from "zod";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { revalidateStore } from "@/lib/admin/util";
import { refreshCachedPrices } from "@/lib/catalog";
import { db } from "@/lib/db";
import { syncDailyRatesIfStale } from "@/lib/live-rates";
import { PURITIES } from "./purities";


const rate = z.union([z.literal(""), z.coerce.number().positive("Rate must be more than 0").max(10_000_000)]);

export async function saveRates(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("rates");
  const current = await db.metalRate.findMany();
  const changes: { purity: Purity; metal: Metal; from: number | null; to: number }[] = [];
  const removals: Purity[] = [];

  for (const p of PURITIES) {
    const raw = String(form.get(p.purity) ?? "").trim().replace(/,/g, "");
    const parsed = rate.safeParse(raw);
    if (!parsed.success) return { ok: false, error: `${p.label}: ${parsed.error.issues[0].message}`, fields: { [p.purity]: parsed.error.issues[0].message } };
    const existing = current.find((c) => c.purity === p.purity);
    if (parsed.data === "") {
      if (existing) removals.push(p.purity);
      continue;
    }
    const value = Math.round(parsed.data * 100) / 100;
    if (!existing || Number(existing.ratePerGram) !== value) {
      changes.push({ purity: p.purity, metal: p.metal, from: existing ? Number(existing.ratePerGram) : null, to: value });
    }
  }

  if (changes.length === 0 && removals.length === 0) return { ok: true, message: "No changes — rates are the same." };

  // Guard against typos like an extra zero: refuse a jump of more than 25% unless confirmed.
  const big = changes.filter((c) => c.from && Math.abs(c.to - c.from) / c.from > 0.25);
  if (big.length && form.get("confirmBig") !== "on") {
    return {
      ok: false,
      error: `${big.map((b) => PURITIES.find((p) => p.purity === b.purity)!.label).join(", ")} changed by more than 25%. Tick "I've checked these rates" to save.`,
      fields: { confirmBig: "required" },
    };
  }

  await db.$transaction([
    ...changes.map((c) =>
      db.metalRate.upsert({
        where: { purity: c.purity },
        update: { ratePerGram: c.to, updatedBy: admin.email },
        create: { purity: c.purity, metal: c.metal, ratePerGram: c.to, updatedBy: admin.email },
      }),
    ),
    ...changes.map((c) => db.rateHistory.create({ data: { purity: c.purity, ratePerGram: c.to, createdBy: admin.email } })),
    db.metalRate.deleteMany({ where: { purity: { in: removals } } }),
  ]);

  const repriced = await refreshCachedPrices();
  await audit(admin, "rates.update", "MetalRate", null, { changes, removals });
  revalidateStore();
  return { ok: true, message: `Rates saved. ${repriced} product prices recalculated.` };
}

export async function syncMarketRates(): Promise<ActionResult> {
  const admin = await assertAdmin("rates");
  const result = await syncDailyRatesIfStale(true);
  if (!result.synced) {
    return { ok: false, error: "Could not reach live bullion feed. Please try again or enter rates manually." };
  }
  await audit(admin, "rates.liveSync", "MetalRate", null, { updated: result.updated });
  return {
    ok: true,
    message:
      result.updated > 0
        ? `Live market rates synced for ${result.updated} purities and product prices updated.`
        : "Market rates are already up to date with today's live bullion quote.",
  };
}
