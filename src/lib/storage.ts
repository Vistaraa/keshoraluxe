import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

import {
  MAX_IMAGE_UPLOAD_BYTES,
  MAX_IMAGE_UPLOAD_MB,
  MAX_MODEL3D_UPLOAD_BYTES,
  MAX_MODEL3D_UPLOAD_MB,
  MAX_VIDEO_UPLOAD_BYTES,
  MAX_VIDEO_UPLOAD_MB,
} from "@/lib/images";
import { isGlb, isMp4, sniffImage } from "@/lib/media-sniff";

/**
 * Media storage. Uses Cloudinary when CLOUDINARY_URL is set
 * (cloudinary://<api_key>:<api_secret>@<cloud_name>), otherwise saves to
 * ./uploads on this server and serves from /api/uploads/… (development).
 */

export const MAX_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_BYTES;
export { MAX_MODEL3D_UPLOAD_BYTES, MAX_VIDEO_UPLOAD_BYTES };

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export class UploadError extends Error {}

function cloudinaryConfig() {
  const url = process.env.CLOUDINARY_URL;
  if (!url) return null;
  const m = url.match(/^cloudinary:\/\/(\w+):([\w-]+)@([\w-]+)$/);
  if (!m) throw new UploadError("CLOUDINARY_URL is not in the form cloudinary://key:secret@cloud");
  return { apiKey: m[1], apiSecret: m[2], cloud: m[3] };
}

async function persistAsset(buf: Buffer, mime: string, ext: string, resourceType: "image" | "video" | "raw", folder: string): Promise<string> {
  const cloud = cloudinaryConfig();
  if (cloud) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${cloud.apiSecret}`).digest("hex");
    const form = new FormData();
    form.set("file", new Blob([new Uint8Array(buf)], { type: mime }));
    form.set("api_key", cloud.apiKey);
    form.set("timestamp", timestamp);
    form.set("folder", folder);
    form.set("signature", signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud.cloud}/${resourceType}/upload`, { method: "POST", body: form });
    const json = (await res.json()) as { secure_url?: string; error?: { message: string } };
    if (!res.ok || !json.secure_url) throw new UploadError(json.error?.message ?? "Cloudinary upload failed");
    return json.secure_url;
  }

  // Serverless hosts (Vercel) have a read-only, temporary disk: uploads must go to Cloudinary there.
  if (process.env.VERCEL) throw new UploadError("Media storage is not set up: add CLOUDINARY_URL in the hosting settings.");
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), buf);
  return `/api/uploads/${name}`;
}

async function optimizeUploadedImage(buf: Buffer, mime: string): Promise<{ buf: Buffer; mime: string; ext: string }> {
  const fallback = { buf, mime, ext: IMAGE_TYPES[mime] };
  if (buf.length < 250 * 1024) return fallback;
  try {
    const pipeline = sharp(buf, { limitInputPixels: 100_000_000 })
      .rotate()
      .resize({ width: 1800, height: 2250, fit: "inside", withoutEnlargement: true });
    let out: Buffer;
    if (mime === "image/png") out = await pipeline.png({ compressionLevel: 9, palette: true }).toBuffer();
    else if (mime === "image/webp") out = await pipeline.webp({ quality: 84 }).toBuffer();
    else if (mime === "image/avif") out = await pipeline.avif({ quality: 75 }).toBuffer();
    else out = await pipeline.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
    // Only use re-encoded output if it actually reduced file size.
    return out.length > 0 && out.length < buf.length ? { buf: out, mime, ext: IMAGE_TYPES[mime] } : fallback;
  } catch {
    return fallback;
  }
}

export async function saveImage(file: File, folder = "keshora"): Promise<string> {
  if (file.size === 0) throw new UploadError("Selected image file is empty");
  if (file.size > MAX_UPLOAD_BYTES) throw new UploadError(`Image is larger than ${MAX_IMAGE_UPLOAD_MB} MB`);
  const raw = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(raw);
  if (type === "image/heic") {
    throw new UploadError("HEIC/HEIF photos are not supported by all web browsers — please export or convert to JPG, PNG, WebP, or AVIF.");
  }
  if (!type || !IMAGE_TYPES[type]) throw new UploadError("Only JPG, PNG, WebP or AVIF images are allowed");
  const optimized = await optimizeUploadedImage(raw, type);
  return persistAsset(optimized.buf, optimized.mime, optimized.ext, "image", folder);
}

export async function saveVideo(file: File, folder = "keshora"): Promise<string> {
  if (file.size === 0) throw new UploadError("Selected video file is empty");
  if (file.size > MAX_VIDEO_UPLOAD_BYTES) throw new UploadError(`Video is larger than ${MAX_VIDEO_UPLOAD_MB} MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  if (!isMp4(buf)) throw new UploadError("Only MP4 video files are allowed");
  return persistAsset(buf, "video/mp4", "mp4", "video", folder);
}

export async function saveModel3d(file: File, folder = "keshora"): Promise<string> {
  if (file.size === 0) throw new UploadError("Selected 3D model file is empty");
  if (file.size > MAX_MODEL3D_UPLOAD_BYTES) throw new UploadError(`3D model is larger than ${MAX_MODEL3D_UPLOAD_MB} MB`);
  const buf = Buffer.from(await file.arrayBuffer());
  if (!isGlb(buf)) throw new UploadError("Only binary .glb (glTF 2.0) 3D models are allowed");
  return persistAsset(buf, "model/gltf-binary", "glb", "raw", folder);
}
