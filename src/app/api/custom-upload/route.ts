import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { saveImage, UploadError } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const since = new Date(Date.now() - 30 * 60 * 1000);
  const hits = await db.authAttempt.count({ where: { key: `custom-upload:${ip}`, createdAt: { gte: since } } });
  if (hits >= 12) {
    return NextResponse.json({ error: "Too many uploads. Please wait a few minutes." }, { status: 429 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select an image file." }, { status: 400 });
    }
    const url = await saveImage(file, "keshora-custom");
    await db.authAttempt.create({ data: { key: `custom-upload:${ip}` } });
    return NextResponse.json({ url });
  } catch (e) {
    const msg = e instanceof UploadError ? e.message : "Could not upload image.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
