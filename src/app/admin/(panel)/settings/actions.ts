"use server";

import { z } from "zod";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { firstIssue, revalidateStore } from "@/lib/admin/util";
import { refreshCachedPrices } from "@/lib/catalog";
import { db } from "@/lib/db";
import { storeSchema } from "@/lib/settings";

const KEYS = Object.keys(storeSchema.shape) as (keyof typeof storeSchema.shape)[];

export async function saveSettings(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("settings");
  const raw: Record<string, unknown> = Object.fromEntries(KEYS.map((k) => [k, String(form.get(k) ?? "").trim()]));
  raw.whatsapp = String(raw.whatsapp).replace(/[^\d]/g, "");
  raw.gstin = String(raw.gstin).toUpperCase();
  raw.codEnabled = form.get("codEnabled") === "on";
  raw.codLimit = String(raw.codLimit).replace(/,/g, "") || "0";
  raw.returnDays = String(raw.returnDays) || "0";
  raw.alertWhatsapp = String(raw.alertWhatsapp).replace(/[^\d]/g, "");
  raw.appointmentSlots = String(raw.appointmentSlots).replace(/\s+/g, "");
  raw.bridalCollectionSlug = String(raw.bridalCollectionSlug || "rajwadi-bridal").toLowerCase();
  const parsed = storeSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };

  const gst = z.coerce.number().min(0).max(28).safeParse(String(form.get("gstPercent") ?? ""));
  if (!gst.success) return { ok: false, error: "GST % must be between 0 and 28", fields: { gstPercent: "0–28" } };
  const gstRate = Math.round(gst.data * 100) / 10000;

  const before = await db.setting.findUnique({ where: { key: "gstRate" } });
  await db.$transaction([
    db.setting.upsert({ where: { key: "store" }, update: { value: parsed.data }, create: { key: "store", value: parsed.data } }),
    db.setting.upsert({ where: { key: "gstRate" }, update: { value: gstRate }, create: { key: "gstRate", value: gstRate } }),
  ]);
  if (before?.value !== gstRate) await refreshCachedPrices();
  await audit(admin, "settings.update", "Setting", "store", { gstRate });
  revalidateStore();
  return { ok: true, message: "Settings saved." };
}
