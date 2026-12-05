import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Keshora Luxe — Royal Heritage Jewellery";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social-share image: the logo on royal maroon. */
export default async function OpengraphImage() {
  const logo = await readFile(path.join(process.cwd(), "public/brand/logo-full.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 50% 40%, #7A1424 0%, #5B0E1A 55%, #2C050C 100%)",
          border: "14px solid #C9A24A",
        }}
      >
        <img src={src} width={420} height={363} alt="" />
        <div style={{ marginTop: 28, fontSize: 30, letterSpacing: 10, color: "#E6C36A" }}>ROYAL HERITAGE JEWELLERY</div>
        <div style={{ marginTop: 12, fontSize: 22, color: "#F3E6CC", opacity: 0.85 }}>BIS hallmarked · Priced at today&apos;s gold rate</div>
      </div>
    ),
    size,
  );
}
