import { describe, expect, it } from "vitest";
import { IMAGE_URL_RE, isDirectImageSrc, OPTIONAL_VIDEO_URL_RE, sizedImageSrc } from "./images";
import { sniffImage } from "./media-sniff";
import { MEDIA_LIBRARY, MEDIA_VIDEOS } from "./media-library";
import { HERO_FALLBACK, PRODUCT_MEDIA, PRODUCTS, TAXONOMY_MEDIA } from "./sample-data";
import { SITE_MEDIA_DEFAULTS } from "./site-media";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const file = (src: string) => path.join(process.cwd(), "public", src);

describe("media URLs", () => {
  it("accepts every library photo and video poster, and the files exist", () => {
    for (const m of MEDIA_LIBRARY) {
      expect(m.src).toMatch(IMAGE_URL_RE);
      expect(existsSync(file(m.src)), m.src).toBe(true);
    }
    for (const v of MEDIA_VIDEOS) {
      expect(v.src).toMatch(OPTIONAL_VIDEO_URL_RE);
      expect(v.poster).toMatch(IMAGE_URL_RE);
      for (const f of [v.src, v.poster, v.srcMobile].filter(Boolean) as string[]) expect(existsSync(file(f)), f).toBe(true);
    }
  });

  it("every assigned photo is a real library file", () => {
    const used = [
      ...Object.values(TAXONOMY_MEDIA).flatMap((m) => [m.image, m.banner]),
      ...HERO_FALLBACK.flatMap((h) => [h.image, h.video].filter(Boolean) as string[]),
      ...Object.values(SITE_MEDIA_DEFAULTS),
      ...Object.values(PRODUCT_MEDIA).flat(),
    ];
    for (const u of used) expect(existsSync(file(u)), u).toBe(true);
  });

  it("rejects other hosts and tricks", () => {
    for (const bad of ["https://evil.com/x.webp", "/media/library/../x.webp", "/media/videos/x.mp4.html", "javascript:alert(1)", "/media/library/a/B.webp"])
      expect(IMAGE_URL_RE.test(bad) && OPTIONAL_VIDEO_URL_RE.test(bad)).toBe(false);
    expect(OPTIONAL_VIDEO_URL_RE.test("https://evil.com/v.mp4")).toBe(false);
    expect(OPTIONAL_VIDEO_URL_RE.test("/api/uploads/abc-123.mp4")).toBe(true);
    expect(OPTIONAL_VIDEO_URL_RE.test("/api/uploads/abc-123.mov")).toBe(false);
    expect(OPTIONAL_VIDEO_URL_RE.test("https://res.cloudinary.com/demo/video/upload/v1/a.mp4")).toBe(true);
    expect(IMAGE_URL_RE.test("/media/library/a/../b.webp")).toBe(false);
  });

  it("every sample product has at least two real photos", () => {
    for (const p of PRODUCTS) expect(PRODUCT_MEDIA[p.sku]?.length ?? 0, p.sku).toBeGreaterThanOrEqual(2);
  });

  it("no generated placeholder art is referenced anywhere", () => {
    expect(existsSync(path.join(process.cwd(), "public/placeholders"))).toBe(false);
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((f) => {
        const full = path.join(dir, f);
        return statSync(full).isDirectory() ? walk(full) : /\.(ts|tsx)$/.test(f) ? [full] : [];
      });
    for (const f of [...walk(path.join(process.cwd(), "src")), ...walk(path.join(process.cwd(), "prisma"))])
      if (!f.endsWith("images.test.ts")) expect(readFileSync(f, "utf8").includes("/placeholders/"), f).toBe(false);
  });

  it("bypasses Next optimizer for local /api/uploads/* and SVGs and appends safe widths", () => {
    expect(isDirectImageSrc("/api/uploads/abc-123.jpg")).toBe(true);
    expect(isDirectImageSrc("/brand/logo.svg")).toBe(true);
    expect(isDirectImageSrc("/media/library/necklaces/royal.webp")).toBe(false);
    expect(isDirectImageSrc("https://res.cloudinary.com/demo/image/upload/a.jpg")).toBe(false);
    expect(sizedImageSrc("/api/uploads/abc-123.jpg", 240)).toBe("/api/uploads/abc-123.jpg?w=240");
    expect(sizedImageSrc("/api/uploads/abc-123.jpg?w=240", 1200)).toBe("/api/uploads/abc-123.jpg?w=1200");
    expect(sizedImageSrc("/api/uploads/clip-1.mp4", 640)).toBe("/api/uploads/clip-1.mp4");
    expect(sizedImageSrc("/media/library/necklaces/royal.webp", 640)).toBe("/media/library/necklaces/royal.webp");
  });

  it("sniffs JPEG, PNG, WebP, direct and mif1-wrapped AVIF, and flags HEIC", () => {
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("image/jpeg");
    expect(sniffImage(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))).toBe("image/png");
    expect(sniffImage(Buffer.from("RIFF\x00\x00\x00\x00WEBPxxxx", "latin1"))).toBe("image/webp");
    const avifDirect = Buffer.alloc(24);
    avifDirect.writeUInt32BE(24, 0);
    avifDirect.write("ftypavif", 4, "ascii");
    expect(sniffImage(avifDirect)).toBe("image/avif");
    const avifMif1 = Buffer.alloc(28);
    avifMif1.writeUInt32BE(28, 0);
    avifMif1.write("ftypmif1\x00\x00\x00\x00mif1avif", 4, "latin1");
    expect(sniffImage(avifMif1)).toBe("image/avif");
    const heic = Buffer.alloc(20);
    heic.writeUInt32BE(20, 0);
    heic.write("ftypheic", 4, "ascii");
    expect(sniffImage(heic)).toBe("image/heic");
    expect(sniffImage(Buffer.from("not an image at all"))).toBeNull();
  });
});
