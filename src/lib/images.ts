/**
 * Image & video URLs the site accepts in product, category, banner and journal records:
 * our own uploads, Cloudinary, or the built-in media library.
 */
export const MAX_IMAGE_UPLOAD_MB = 15;
export const MAX_IMAGE_UPLOAD_BYTES = MAX_IMAGE_UPLOAD_MB * 1024 * 1024;
export const MAX_VIDEO_UPLOAD_MB = 8;
export const MAX_VIDEO_UPLOAD_BYTES = MAX_VIDEO_UPLOAD_MB * 1024 * 1024;
export const MAX_MODEL3D_UPLOAD_MB = 15;
export const MAX_MODEL3D_UPLOAD_BYTES = MAX_MODEL3D_UPLOAD_MB * 1024 * 1024;

export const ALLOWED_UPLOAD_WIDTHS = [240, 640, 1200, 1600] as const;
export type UploadImageWidth = (typeof ALLOWED_UPLOAD_WIDTHS)[number];

export const IMAGE_URL_RE =
  /^(\/api\/uploads\/[a-z0-9-]+\.(jpg|png|webp|avif)|\/media\/(library\/[a-z-]+|videos)\/[a-z0-9-]+\.webp|https:\/\/res\.cloudinary\.com\/\S+)$/;

/** Same, also allowing "" for optional images. */
export const OPTIONAL_IMAGE_URL_RE = new RegExp(`^$|${IMAGE_URL_RE.source}`);

/** Uploaded MP4 files, built-in library videos, or Cloudinary videos. */
export const VIDEO_URL_RE =
  /^(\/api\/uploads\/[a-z0-9-]+\.mp4|\/media\/videos\/[a-z0-9-]+\.mp4|https:\/\/res\.cloudinary\.com\/\S+\/video\/upload\/\S+\.(mp4|webm))$/;

/** Uploaded binary 3D models (.glb), or Cloudinary raw .glb URLs. */
export const MODEL3D_URL_RE =
  /^(\/api\/uploads\/[a-z0-9-]+\.glb|https:\/\/res\.cloudinary\.com\/\S+\.glb)$/;

/** Background & product videos: "" = none. */
export const OPTIONAL_VIDEO_URL_RE = new RegExp(`^$|${VIDEO_URL_RE.source}`);

/** Bypass /_next/image optimization for SVGs and locally uploaded /api/uploads/* files so uploads render immediately. */
export function isDirectImageSrc(url: string): boolean {
  return url.endsWith(".svg") || url.startsWith("/api/uploads/");
}

/** Appends a safe cached resize width for local /api/uploads/* photos so thumbnails don't fetch multi-MB originals. */
export function sizedImageSrc(url: string, width: UploadImageWidth): string {
  if (!url.startsWith("/api/uploads/")) return url;
  const clean = url.split("?")[0];
  if (clean.endsWith(".mp4") || clean.endsWith(".glb")) return clean;
  return `${clean}?w=${width}`;
}
