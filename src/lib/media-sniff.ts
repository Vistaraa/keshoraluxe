/**
 * Binary magic-byte inspection for uploaded images and MP4 videos.
 * Never trusts client-provided MIME type or filename extensions alone.
 */
export function sniffImage(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";

  // ISO-BMFF container (AVIF may use major brand 'avif'/'avis' or 'mif1' with 'avif' in compatible brands).
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const boxSize = Math.min(buf.readUInt32BE(0), buf.length, 128);
    const brands: string[] = [buf.subarray(8, 12).toString("ascii")];
    for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
      brands.push(buf.subarray(offset, offset + 4).toString("ascii"));
    }
    if (brands.includes("avif") || brands.includes("avis")) return "image/avif";
    if (brands.some((b) => b === "heic" || b === "heix" || b === "hevc" || b === "hevx")) return "image/heic";
  }
  return null;
}

/** Verifies real ISO Base Media File Format (`ftyp` MP4/M4V box). */
export function isMp4(buf: Buffer): boolean {
  return buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp";
}

/** Verifies real binary glTF 2.0 (`.glb`) header (`glTF` magic + version 2). */
export function isGlb(buf: Buffer): boolean {
  return buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "glTF" && buf.readUInt32LE(4) === 2;
}
