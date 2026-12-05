import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Notice, PageTitle } from "@/components/admin/ui";
import { can, requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formOptions } from "../data";
import { emptyTranslation, type ProductFormValues } from "../form-values";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "Edit product" };

const str = (v: unknown) => (v == null ? "" : String(v));

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const admin = await requireAdmin("products");
  const { id } = await params;
  const { created } = await searchParams;
  const [p, opts] = await Promise.all([
    db.product.findUnique({
      where: { id },
      include: { translations: true, images: { orderBy: { sortOrder: "asc" } }, stones: true, collections: { select: { id: true } } },
    }),
    formOptions(),
  ]);
  if (!p) notFound();

  const tr = (locale: "en" | "gu" | "hi") => {
    const t = p.translations.find((x) => x.locale === locale);
    return t
      ? { name: t.name, tagline: str(t.tagline), description: str(t.description), karigarNote: str(t.karigarNote), seoTitle: str(t.seoTitle), seoDesc: str(t.seoDesc) }
      : emptyTranslation();
  };

  const initial: ProductFormValues = {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    status: p.status,
    categoryId: p.categoryId,
    collectionIds: p.collections.map((c) => c.id),
    gender: p.gender,
    occasions: p.occasions as ProductFormValues["occasions"],
    tags: p.tags.join(", "),
    purity: p.purity,
    metalColour: p.metalColour,
    grossWeight: str(p.grossWeight),
    netWeight: str(p.netWeight),
    huid: str(p.huid),
    dimensions: str(p.dimensions),
    pricingMode: p.pricingMode,
    fixedPrice: str(p.fixedPrice),
    makingType: p.makingType ?? "",
    makingValue: str(p.makingValue),
    otherCharges: str(p.otherCharges),
    stock: str(p.stock),
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    isBestseller: p.isBestseller,
    videoUrl: str(p.videoUrl),
    videos: p.videos.length ? p.videos : p.videoUrl ? [p.videoUrl] : [],
    spinFrames: p.spinFrames,
    model3dUrl: str(p.model3dUrl),
    translations: { en: tr("en"), gu: tr("gu"), hi: tr("hi") },
    stones: p.stones.map((s) => ({
      type: s.type,
      name: str(s.name),
      count: str(s.count),
      carat: str(s.carat),
      price: str(s.price),
      clarity: str(s.clarity),
      colour: str(s.colour),
      certNo: str(s.certNo),
    })),
    images: p.images.map((i) => ({ url: i.url, alt: str(i.alt) })),
  };

  return (
    <>
      <PageTitle title={tr("en").name || p.sku} subtitle={`SKU ${p.sku}`} />
      {created && (
        <div className="mb-6">
          <Notice>Product created. You can keep editing below.</Notice>
        </div>
      )}
      {/* key: fresh form per product; same key after a save so the "saved" message stays */}
      <ProductForm key={p.id} {...opts} initial={initial} canDelete={can(admin.role, "products.delete")} />
    </>
  );
}
