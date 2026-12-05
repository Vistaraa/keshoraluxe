import type { Metadata } from "next";
import { PageTitle } from "@/components/admin/ui";
import { can, requireAdmin } from "@/lib/admin/auth";
import { formOptions } from "../data";
import { emptyTranslation } from "../form-values";
import { ProductForm } from "../ProductForm";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const admin = await requireAdmin("products");
  const opts = await formOptions();
  return (
    <>
      <PageTitle title="New product" subtitle="Fill in English first; Gujarati and Hindi are optional and fall back to English." />
      <ProductForm
        {...opts}
        canDelete={can(admin.role, "products.delete")}
        initial={{
          sku: "",
          slug: "",
          status: "DRAFT",
          categoryId: "",
          collectionIds: [],
          gender: "WOMEN",
          occasions: [],
          tags: "",
          purity: "K22",
          metalColour: "YELLOW",
          grossWeight: "",
          netWeight: "",
          huid: "",
          dimensions: "",
          pricingMode: "GOLD_RATE",
          fixedPrice: "",
          makingType: "",
          makingValue: "",
          otherCharges: "45",
          stock: "1",
          isFeatured: false,
          isNewArrival: true,
          isBestseller: false,
          videoUrl: "",
          videos: [],
          spinFrames: [],
          model3dUrl: "",
          translations: { en: emptyTranslation(), gu: emptyTranslation(), hi: emptyTranslation() },
          stones: [],
          images: [],
        }}
      />
    </>
  );
}
