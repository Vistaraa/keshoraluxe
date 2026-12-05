"use server";

import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { firstIssue, revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { SITE_MEDIA_FIELDS, siteMediaSchema } from "@/lib/site-media";

export async function saveSiteMedia(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const parsed = siteMediaSchema.safeParse(Object.fromEntries(SITE_MEDIA_FIELDS.map((f) => [f.key, String(form.get(f.key) ?? "").trim()])));
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  await db.setting.upsert({ where: { key: "media" }, update: { value: parsed.data }, create: { key: "media", value: parsed.data } });
  await audit(admin, "media.update", "Setting", "media");
  revalidateStore();
  return { ok: true, message: "Saved — the website now shows these photos and videos." };
}
