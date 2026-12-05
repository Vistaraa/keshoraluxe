import { describe, expect, it } from "vitest";
import { productSchema, type ProductInput } from "./schema";

const t = { name: "", tagline: "", description: "", karigarNote: "", seoTitle: "", seoDesc: "" };

const valid: ProductInput = {
  sku: "kl-er-099",
  slug: "test-jhumka",
  status: "DRAFT",
  categoryId: "cat1",
  collectionIds: [],
  gender: "WOMEN",
  occasions: ["wedding"],
  tags: "",
  purity: "K22",
  metalColour: "YELLOW",
  grossWeight: "12.5",
  netWeight: "11.2",
  huid: "",
  dimensions: "",
  pricingMode: "GOLD_RATE",
  fixedPrice: "",
  makingType: "PERCENT",
  makingValue: "14",
  otherCharges: "45",
  stock: "2",
  isFeatured: false,
  isNewArrival: true,
  isBestseller: false,
  videoUrl: "",
  translations: { en: { ...t, name: "Test Jhumka" }, gu: t, hi: t },
  stones: [],
  images: [],
} as unknown as ProductInput;

const issues = (input: ProductInput) => {
  const r = productSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.path.join("."));
};

describe("productSchema", () => {
  it("accepts a valid draft and normalises it", () => {
    const r = productSchema.parse(valid);
    expect(r.sku).toBe("KL-ER-099");
    expect(r.netWeight).toBe(11.2);
    expect(r.makingValue).toBe(14);
  });

  it("requires an English name", () => {
    expect(issues({ ...valid, translations: { en: t, gu: t, hi: t } })).toContain("translations.en.name");
  });

  it("rejects net weight above gross weight", () => {
    expect(issues({ ...valid, netWeight: "13" } as ProductInput)).toContain("netWeight");
  });

  it("requires a fixed price in FIXED mode", () => {
    expect(issues({ ...valid, pricingMode: "FIXED" })).toContain("fixedPrice");
  });

  it("requires making type and value together", () => {
    expect(issues({ ...valid, makingValue: "" } as ProductInput)).toContain("makingValue");
    expect(issues({ ...valid, makingType: "", makingValue: "" } as ProductInput)).toEqual([]);
  });

  it("caps percentage making at 100", () => {
    expect(issues({ ...valid, makingValue: "140" } as ProductInput)).toContain("makingValue");
  });

  it("needs an image before going live", () => {
    expect(issues({ ...valid, status: "LIVE" })).toContain("images");
    expect(issues({ ...valid, status: "LIVE", images: [{ url: "/api/uploads/abc-123.jpg", alt: "" }] })).toEqual([]);
  });

  it("only accepts images from our uploader, Cloudinary or placeholders", () => {
    expect(issues({ ...valid, images: [{ url: "https://evil.example/x.jpg", alt: "" }] })).toContain("images.0.url");
    expect(issues({ ...valid, images: [{ url: "/api/uploads/../../etc/passwd", alt: "" }] })).toContain("images.0.url");
    expect(issues({ ...valid, images: [{ url: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg", alt: "" }] })).toEqual([]);
  });

  it("validates SKU, slug and HUID formats", () => {
    expect(issues({ ...valid, sku: "KL ER 1" })).toContain("sku");
    expect(issues({ ...valid, slug: "Test Jhumka" })).toContain("slug");
    expect(issues({ ...valid, huid: "AB12" })).toContain("huid");
    expect(issues({ ...valid, huid: "ab12cd" })).toEqual([]);
  });

  it("accepts up to 2 valid MP4 videos and rejects a 3rd", () => {
    expect(
      issues({
        ...valid,
        videos: ["/api/uploads/demo-1.mp4", "/media/videos/hero-craft.mp4"],
      }),
    ).toEqual([]);
    expect(
      issues({
        ...valid,
        videos: [
          "/api/uploads/demo-1.mp4",
          "/api/uploads/demo-2.mp4",
          "/api/uploads/demo-3.mp4",
        ],
      }),
    ).toContain("videos");
  });

  it("accepts up to 48 spinFrames and valid .glb 3D model URLs", () => {
    expect(
      issues({
        ...valid,
        spinFrames: ["/api/uploads/frame-1.webp", "/api/uploads/frame-2.webp"],
        model3dUrl: "/api/uploads/ring-3d.glb",
      } as unknown as ProductInput),
    ).toEqual([]);
    expect(
      issues({
        ...valid,
        model3dUrl: "https://evil.example/ring.glb",
      } as unknown as ProductInput),
    ).toContain("model3dUrl");
  });

  it("parses comma/rupee-formatted numeric inputs and avoids generic 'Invalid input' errors", () => {
    const parsed = productSchema.parse({
      ...valid,
      pricingMode: "FIXED",
      fixedPrice: "₹1,25,000",
      otherCharges: "1,250",
      makingType: "",
      makingValue: "",
    } as unknown as ProductInput);
    expect(parsed.fixedPrice).toBe(125000);
    expect(parsed.otherCharges).toBe(1250);

    const bad = productSchema.safeParse({
      ...valid,
      grossWeight: "12g",
      makingValue: "14%",
      otherCharges: "abc",
    } as unknown as ProductInput);
    expect(bad.success).toBe(false);
    if (!bad.success) {
      for (const issue of bad.error.issues) {
        expect(issue.message).not.toMatch(/^Invalid input/i);
      }
    }
  });
});
